package challenge

import (
	"encoding/json"
	"os"
	"os/exec"
	"path/filepath"
	"reflect"
	"regexp"
	"strings"
	"testing"
)

func TestPlainBuildKeepsNames(t *testing.T) {
	b, err := New(nil)
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(b.JS, "ua_") || !strings.Contains(b.JS, "ua:") {
		t.Fatal("plain build should ship ua, not ua_")
	}
	in := `{"t":"tok","c":"7","s":{"ua":"Mozilla","w":{"hwc":8},"brands":[{"brand":"x","version":"1"}]},"p":""}`
	if !b.Accepts([]byte(in)) {
		t.Fatal("plain build must accept plain keys")
	}
	out, err := b.Decode([]byte(in))
	if err != nil {
		t.Fatal(err)
	}
	var got, want any
	json.Unmarshal(out, &got)
	json.Unmarshal([]byte(in), &want)
	if a, _ := json.Marshal(got); string(a) != string(mustMarshal(want)) {
		t.Fatalf("round trip changed the payload:\n%s\n%s", a, mustMarshal(want))
	}
}

func TestSeededBuild(t *testing.T) {
	a, err := New([]byte("install-1:day-100"))
	if err != nil {
		t.Fatal(err)
	}
	again, _ := New([]byte("install-1:day-100"))
	other, _ := New([]byte("install-1:day-101"))
	if a.JS != again.JS {
		t.Fatal("same seed must give the same script")
	}
	if a.JS == other.JS || a.token == other.token && a.keys["ua"] == other.keys["ua"] {
		t.Fatal("another seed must give another script")
	}
	if regexp.MustCompile(`\b\w+_:`).MatchString(a.JS) {
		t.Fatal("a payload key kept its underscore")
	}
	if !strings.Contains(a.JS, "CreepJS") || strings.Count(a.JS, "Cap, https://github.com/tiagozip/cap") != 2 {
		t.Fatal("license comment dropped")
	}

	ship := map[string]string{}
	for s, p := range a.keys {
		ship[p] = s
	}
	sent := `{"` + ship["t"] + `":"tok","` + ship["s"] + `":{"` + ship["ua"] + `":"Mozilla","` + ship["w"] + `":{"` + ship["hwc"] + `":8}},"t":"forged","ua":"x"}`
	if !a.Accepts([]byte(sent)) || other.Accepts([]byte(sent)) {
		t.Fatal("Accepts must recognise only its own build")
	}
	out, err := a.Decode([]byte(sent))
	if err != nil {
		t.Fatal(err)
	}
	if string(out) != `{"s":{"ua":"Mozilla","w":{"hwc":8}},"t":"tok"}` {
		t.Fatalf("decoded %s", out)
	}
	if out, _ := a.Decode([]byte(`{"t":"tok","s":{"ua":"x"}}`)); string(out) != `{}` {
		t.Fatalf("plain keys must not pass a seeded build: %s", out)
	}
}

// The renamed, minified script must still parse.
func TestBuildParses(t *testing.T) {
	node, err := exec.LookPath("node")
	if err != nil {
		t.Skip("node not installed")
	}
	b, err := New([]byte("seed"))
	if err != nil {
		t.Fatal(err)
	}
	f := filepath.Join(t.TempDir(), "c.js")
	os.WriteFile(f, []byte(b.JS), 0o644)
	if out, err := exec.Command(node, "--check", f).CombinedOutput(); err != nil {
		t.Fatalf("%v\n%s", err, out)
	}
}

func mustMarshal(v any) []byte { b, _ := json.Marshal(v); return b }

// Encode is Decode's inverse for everything a build ships, nested keys
// included, and its output reads as that build's and no other's.
func TestEncodeRoundTrip(t *testing.T) {
	a, _ := New([]byte("seed-a"))
	b, _ := New([]byte("seed-b"))
	plain := `{"t":"tok","c":"7","k":"key","p":"1","s":{"ua":"x","brands":[{"brand":"B","version":"1"}],"w":{"hwc":4},"x":{"fw":[1.5,2]}}}`
	enc, err := a.Encode([]byte(plain))
	if err != nil {
		t.Fatal(err)
	}
	if strings.Contains(string(enc), `"ua"`) || strings.Contains(string(enc), `"brand"`) {
		t.Fatalf("plain names left: %s", enc)
	}
	if !a.Accepts(enc) || b.Accepts(enc) {
		t.Fatal("encoded payload must read as its own build's only")
	}
	dec, err := a.Decode(enc)
	if err != nil {
		t.Fatal(err)
	}
	var x, y any
	json.Unmarshal([]byte(plain), &x)
	json.Unmarshal(dec, &y)
	if !reflect.DeepEqual(x, y) {
		t.Fatalf("round trip:\n%s\n%s", plain, dec)
	}
}
