package challenge

import (
	"context"
	"crypto/pbkdf2"
	"crypto/sha256"
	"encoding/base64"
	"encoding/json"
	"io"
	"math/bits"
	"net/http"
	"net/http/httptest"
	"os"
	"os/exec"
	"strconv"
	"strings"
	"testing"
	"time"
)

// Set CHALLENGE_CHROME to a Chrome, Chromium or Edge binary when none is on PATH.
func chrome(t *testing.T) string {
	bin := os.Getenv("CHALLENGE_CHROME")
	for _, name := range []string{"google-chrome", "chromium", "chromium-browser"} {
		if bin != "" {
			break
		}
		bin, _ = exec.LookPath(name)
	}
	if bin == "" {
		t.Skip("no Chrome; set CHALLENGE_CHROME")
	}
	return bin
}

// Runs a renamed, minified build in a real browser and reads what it sends.
func TestBuildInChrome(t *testing.T) {
	sub := runInChrome(t, "", true)
	if sub.S.W == nil || sub.S.W.UA != sub.S.UA || sub.S.W.HWC == 0 {
		t.Errorf("worker signals missing: %+v", sub.S)
	}
	if sub.S.Arch == "" || sub.S.DDG || sub.S.PDF == nil {
		t.Errorf("arch, ddg or pdf wrong: %q %v %v", sub.S.Arch, sub.S.DDG, sub.S.PDF)
	}
	for _, l := range sub.S.Tamp {
		if !strings.HasPrefix(l, "webdriver:") {
			t.Errorf("an unpatched browser reported a lie: %s", l)
		}
	}
}

// A page whose CSP blocks blob workers still gets a proof of work, solved on
// the main thread, and no worker view.
func TestWorkerBlockedFallsBack(t *testing.T) {
	for _, pbkdf := range []bool{true, false} {
		sub := runInChrome(t, "worker-src 'none'", pbkdf)
		if sub.S.W != nil {
			t.Errorf("worker view sent although workers were blocked: %+v", sub.S.W)
		}
	}
}

// A token without a PBKDF2 puzzle (pow_cost 0, or the server was busy) gets
// the hashcash in the worker.
func TestHashcashToken(t *testing.T) {
	if sub := runInChrome(t, "", false); sub.K != "" {
		t.Errorf("hashcash answer carries a key: %q", sub.K)
	}
}

type submission struct {
	T string `json:"t"`
	C string `json:"c"`
	K string `json:"k"`
	S struct {
		UA   string   `json:"ua"`
		Eng  string   `json:"eng"`
		Tamp []string `json:"tamp"`
		Arch string   `json:"arch"`
		DDG  bool     `json:"ddg"`
		PDF  *bool    `json:"pdf"`
		BH   *struct {
			V   int       `json:"v"`
			Env []float64 `json:"env"`
			N   []int     `json:"n"`
		} `json:"bh"`
		TM  []float64 `json:"tm"`
		RS  string    `json:"rs"`
		CSS string    `json:"css"`
		X   *struct {
			FW  []float64 `json:"fw"`
			LG1 bool      `json:"lg1"`
			Inn [2]int    `json:"inner"`
			Ag  []string  `json:"ag"`
			Ig  []string  `json:"ig"`
		} `json:"x"`
		W *struct {
			HWC int    `json:"hwc"`
			UA  string `json:"ua"`
			RS  string `json:"rs"`
		} `json:"w"`
		Brands []struct {
			Brand string `json:"brand"`
		} `json:"brands"`
	} `json:"s"`
}

// pbkdfAnswer is the counter the PBKDF2 test tokens hide.
const pbkdfAnswer = 137

func runInChrome(t *testing.T, csp string, pbkdf bool) submission {
	t.Helper()
	bin := chrome(t)
	b, err := New([]byte("browser-test"))
	if err != nil {
		t.Fatal(err)
	}
	nonce, diff := "nonce123", 10
	c := map[string]any{"n": nonce, "d": diff}
	var key []byte
	if pbkdf {
		salt := []byte("0123456789abcdef")
		nonce = base64.RawURLEncoding.EncodeToString(salt)
		key, _ = pbkdf2.Key(sha256.New, string([]byte{0, 0, 0, pbkdfAnswer}), salt, 2000, 32)
		c = map[string]any{"n": nonce, "d": diff, "x": 2000, "m": 500, "p": base64.RawURLEncoding.EncodeToString(key[:16])}
	}
	claims, _ := json.Marshal(c)
	tok := base64.RawURLEncoding.EncodeToString(claims) + ".sig"
	page := `<!doctype html><html><head><meta name="ab-token" content="` + tok + `"><meta name="ab-diff" content="` + strconv.Itoa(diff) + `"></head>` +
		`<body><div id="box"><p id="msg"></p></div><script>` + b.JS + `</script></body></html>`

	got := make(chan []byte, 1)
	srv := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		if r.URL.Path == "/.bebbanburg/verify" {
			body, _ := io.ReadAll(r.Body)
			got <- body
			w.Header().Set("Content-Type", "application/json")
			io.WriteString(w, `{"ok":false,"ref":"done"}`)
			return
		}
		if csp != "" {
			w.Header().Set("Content-Security-Policy", csp)
		}
		w.Header().Set("Content-Type", "text/html")
		io.WriteString(w, page)
	}))
	defer srv.Close()

	// --dump-dom returns before the worker finishes, so keep Chrome open until the POST arrives.
	ctx, cancel := context.WithCancel(context.Background())
	defer cancel()
	// Not t.TempDir: on Windows Chrome's crash handler outlives the browser and
	// holds a file in the profile, which would fail the test at cleanup.
	profile, err := os.MkdirTemp("", "challenge-chrome-")
	if err != nil {
		t.Fatal(err)
	}
	defer os.RemoveAll(profile)
	cmd := exec.CommandContext(ctx, bin, "--headless", "--no-sandbox", "--disable-gpu", "--remote-debugging-port=0",
		"--user-data-dir="+profile, srv.URL)
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	defer cmd.Wait()

	var body []byte
	select {
	case body = <-got:
	case <-time.After(60 * time.Second):
		t.Fatal("the script never posted a submission")
	}
	cancel()
	if !b.Accepts(body) {
		t.Fatalf("build does not accept its own submission: %s", body)
	}
	plain, err := b.Decode(body)
	if err != nil {
		t.Fatal(err)
	}
	var sub submission
	if err := json.Unmarshal(plain, &sub); err != nil {
		t.Fatal(err)
	}
	if sub.T != tok {
		t.Errorf("token missing: %s", plain)
	}
	if pbkdf {
		if sub.C != strconv.Itoa(pbkdfAnswer) || sub.K != base64.RawURLEncoding.EncodeToString(key) {
			t.Errorf("PBKDF2 answer %q %q, want counter %d", sub.C, sub.K, pbkdfAnswer)
		}
	} else if sum := sha256.Sum256([]byte(nonce + ":" + sub.C)); sub.C == "" || leadingZeros(sum[:]) < diff {
		t.Errorf("proof of work %q does not meet %d bits", sub.C, diff)
	}
	if sub.S.UA == "" || sub.S.Eng != "v8" || len(sub.S.Brands) == 0 {
		t.Errorf("main-thread signals missing: %s", plain)
	}
	if sub.S.BH == nil || sub.S.BH.V != 1 || len(sub.S.BH.Env) != 8 || len(sub.S.BH.N) != 11 {
		t.Errorf("behaviour trace missing: %s", plain)
	}
	t.Logf("stage ms %v", sub.S.TM)
	if len(sub.S.TM) != 4 || sub.S.TM[3] <= 0 {
		t.Errorf("stage timings missing: %v", sub.S.TM)
	}
	if sub.S.RS == "" || (sub.S.W != nil && sub.S.W.RS != sub.S.RS) {
		t.Errorf("seeded render differs between page and worker: %s", plain)
	}
	if x := sub.S.X; x == nil || len(x.FW) != 17 || !x.LG1 || x.Inn[0] == 0 || len(x.Ag) != 0 || len(x.Ig) != 0 {
		t.Errorf("consistency probes missing or dirty: %s", plain)
	}
	return sub
}

func leadingZeros(b []byte) int {
	n := 0
	for _, x := range b {
		if x != 0 {
			return n + bits.LeadingZeros8(x)
		}
		n += 8
	}
	return n
}
