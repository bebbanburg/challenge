// Package challenge ships the in-browser check and gives each install its own copy:
// every payload key (a property ending in "_" in src/) is renamed from a seed, so a
// solver that forges submissions has to read each site's script, again after each
// rotation.
package challenge

import (
	"bytes"
	"crypto/sha256"
	_ "embed"
	"encoding/json"
	"errors"
	"fmt"
	"math/rand/v2"
	"slices"
	"strings"

	"github.com/evanw/esbuild/pkg/api"
)

//go:embed dist/challenge.js
var source string

// Build is the script for one seed and the key map to read what it sends.
type Build struct {
	JS    string
	keys  map[string]string // shipped name -> plain name ("Qx7" -> "ua")
	token string            // shipped name of the submission's token key
}

const keyPattern = "_$"

// New renames every payload key to a name drawn from seed. A nil seed keeps the
// plain names, for tests and debugging.
func New(seed []byte) (*Build, error) {
	names, err := payloadKeys()
	if err != nil {
		return nil, err
	}
	cache := make(map[string]any, len(names))
	if seed == nil {
		for _, n := range names {
			cache[n] = strings.TrimSuffix(n, "_")
		}
	} else {
		h := sha256.Sum256(seed)
		rng := rand.New(rand.NewChaCha8(h))
		used := map[string]bool{}
		for _, n := range names {
			var c string
			for c == "" || used[c] || strings.Contains(source, c) {
				c = randomName(rng)
			}
			used[c] = true
			cache[n] = c
		}
	}
	res := api.Transform(source, api.TransformOptions{
		Loader:            api.LoaderJS,
		Target:            api.ES2017,
		MinifyWhitespace:  true,
		MinifyIdentifiers: true,
		MinifySyntax:      true,
		LegalComments:     api.LegalCommentsInline,
		MangleProps:       keyPattern,
		ReserveProps:      "^__.*__$",
		MangleCache:       cache,
	})
	if len(res.Errors) > 0 {
		return nil, fmt.Errorf("challenge: %s", res.Errors[0].Text)
	}
	b := &Build{JS: string(res.Code), keys: make(map[string]string, len(res.MangleCache))}
	for plain, shipped := range res.MangleCache {
		s, ok := shipped.(string)
		if !ok {
			continue
		}
		b.keys[s] = strings.TrimSuffix(plain, "_")
		if plain == "t_" {
			b.token = s
		}
	}
	if b.token == "" {
		return nil, errors.New("challenge: script has no token key")
	}
	return b, nil
}

// Keys lists every payload key the script can send, without the trailing "_".
func Keys() ([]string, error) {
	names, err := payloadKeys()
	if err != nil {
		return nil, err
	}
	for i, n := range names {
		names[i] = strings.TrimSuffix(n, "_")
	}
	return names, nil
}

// payloadKeys lists the properties the script sends, as esbuild sees them.
func payloadKeys() ([]string, error) {
	res := api.Transform(source, api.TransformOptions{Loader: api.LoaderJS, MangleProps: keyPattern, ReserveProps: "^__.*__$", MangleCache: map[string]any{}})
	if len(res.Errors) > 0 {
		return nil, fmt.Errorf("challenge: %s", res.Errors[0].Text)
	}
	var out []string
	for k, v := range res.MangleCache {
		if _, ok := v.(string); ok {
			out = append(out, k)
		}
	}
	slices.Sort(out)
	return out, nil
}

const (
	first = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"
	rest  = first + "0123456789"
)

func randomName(rng *rand.Rand) string {
	b := []byte{first[rng.IntN(len(first))]}
	for range 1 + rng.IntN(2) {
		b = append(b, rest[rng.IntN(len(rest))])
	}
	return string(b)
}

// Accepts reports whether body was sent by this build's script.
func (b *Build) Accepts(body []byte) bool {
	var top map[string]json.RawMessage
	if json.Unmarshal(body, &top) != nil {
		return false
	}
	_, ok := top[b.token]
	return ok
}

// Decode rewrites a submission to the plain key names. Keys this build did not
// ship are dropped, so a payload written against the plain names reads as empty.
func (b *Build) Decode(body []byte) ([]byte, error) {
	d := json.NewDecoder(bytes.NewReader(body))
	d.UseNumber()
	var v any
	if err := d.Decode(&v); err != nil {
		return nil, err
	}
	return json.Marshal(rename(v, b.keys))
}

// Encode rewrites a submission with plain key names to what this build's
// script would send, for a server checking itself end to end.
func (b *Build) Encode(plain []byte) ([]byte, error) {
	shipped := make(map[string]string, len(b.keys))
	for s, p := range b.keys {
		shipped[p] = s
	}
	d := json.NewDecoder(bytes.NewReader(plain))
	d.UseNumber()
	var v any
	if err := d.Decode(&v); err != nil {
		return nil, err
	}
	return json.Marshal(rename(v, shipped))
}

func rename(v any, keys map[string]string) any {
	switch t := v.(type) {
	case map[string]any:
		out := make(map[string]any, len(t))
		for k, x := range t {
			if to, ok := keys[k]; ok {
				out[to] = rename(x, keys)
			}
		}
		return out
	case []any:
		for i := range t {
			t[i] = rename(t[i], keys)
		}
	}
	return v
}
