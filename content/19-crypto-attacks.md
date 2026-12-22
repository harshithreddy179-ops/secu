@@ crypto-padding | The padding oracle | 16
A [[padding oracle]] lets you decrypt a message, byte by byte, without ever knowing the key, as long as the server will tell you one thing: whether the padding was valid. It is the clearest lesson in cryptography: a tiny leak becomes total.

## The problem, and why it matters

AES in [[CBC]] mode encrypts in 16-byte blocks, so the message is padded to a multiple of 16 (the usual scheme, PKCS#7, fills with bytes whose value is the number of padding bytes). When a server decrypts, it checks the padding. If it reacts differently to "bad padding" than to "decrypted fine but failed later", that difference is an oracle. This is not theory: it broke parts of TLS (the 2010 and later "Lucky Thirteen" and earlier BEAST-era work) and countless web apps that distinguished the two errors.

## How it works inside

In CBC, each plaintext block is `P = D(C) XOR C_prev`, where `D` is the block decrypt and `C_prev` is the previous ciphertext block. You cannot compute `D(C)` without the key, but you can **change `C_prev`**, because it is just bytes you send. If you make the last byte of your forged `C_prev` such that the padding comes out valid, you have learned `D(C)`'s last byte: it equals `your_byte XOR 0x01`. Then `P = D(C) XOR real_C_prev`. Walk the bytes from the end, and the whole block falls.

```text The leak, one byte at a time
try C_prev' with last byte = 0..255, ask the oracle
when padding is valid -> D(C)[15] = guess XOR 0x01
then force 0x02 0x02 to get D(C)[14], and so on
```

## Walkthrough on our toy service

We built a service that encrypts a secret and an oracle that answers only "padding valid?" true or false. The attack code sends forged blocks and recovers the plaintext with no key:

```text Real output
recovered plaintext (with padding): b'the password is swordfish\x07\x07\x07\x07\x07\x07\x07'
unpadded: b'the password is swordfish'
```

Nothing but the yes/no padding answer was used. The `\x07` bytes are the valid PKCS#7 padding, which the attack also reveals.

## Root cause and the repair

Root cause: **the server revealed whether decryption's padding was valid.** Two fixes, used together:

```text The repair
1. Authenticate first: use AES-GCM or encrypt-then-MAC, and verify the MAC
   BEFORE decrypting. A tampered ciphertext is rejected with one identical error.
2. Make every failure look and time the same: one error message, constant time.
```

:::fix
- Prefer an authenticated mode (AES-GCM, ChaCha20-Poly1305) so tampering is caught by the tag before any padding is examined.
- If you must use CBC, encrypt-then-MAC and check the MAC in constant time first; never decrypt unauthenticated data.
- Return one error for all decryption failures, and do not let timing differ.
:::

## Detection

```text What the logs show
- many decryption requests that differ by one byte, walking a position
- a burst of "bad padding" vs "ok" responses from one client
- 256 tries clustered per byte of the message
```

:::weak
Hiding the error message is not enough: a timing difference, or a different HTTP status, or even a different response length still answers "valid padding?". The fix is to authenticate before decrypting, so the question is never reachable.
:::

{{lab:crypto-attacks}}

```quiz
Q: What single piece of information does a padding oracle leak?
- [ ] The key
- [x] Whether the padding of a decrypted message was valid
- [ ] The plaintext directly
- [ ] The IV
> That one yes/no, repeated, is enough to decrypt the whole message.

Q: Why can an attacker learn D(C) without the key?
- [ ] The key is in the IV
- [x] They control the previous ciphertext block, so a valid-padding result reveals D(C) XOR the forced pad value
- [ ] AES is broken
- [ ] CBC has no key
> P = D(C) XOR C_prev, and C_prev is attacker-controlled.

Q: What is the strongest fix?
- [ ] A longer key
- [x] Authenticate before decrypting (AES-GCM or encrypt-then-MAC), so tampered data is rejected before padding is checked
- [ ] Hiding the error text
- [ ] Using a new IV each time
> If the MAC check fails first, the padding question is never reachable.

Q: Why is hiding the error message alone insufficient?
- [ ] It is enough
- [x] Timing, status codes or response length can still reveal whether padding was valid
- [ ] Attackers cannot read errors
- [ ] It changes the key
> Any observable difference is an oracle.

Q: Roughly how many oracle queries decrypt one byte?
- [ ] One
- [x] Up to 256, trying each possible value
- [ ] Millions
- [ ] None
> A burst of ~256 tries per byte is a signature of the attack.
```

:::challenge
Extend the toy service so the oracle returns the same error for bad padding and for a failed MAC, but leaves a 5-millisecond timing difference. Show that the attack still works by timing the responses, then remove the difference with a constant-time check and show it fails.
:::

:::sources Prerequisites and sources
Prerequisites: [Symmetric encryption and modes](#l-crypto-sym). About 90 minutes. Sources: the PKCS#7 padding definition (RFC 5652), NIST SP 800-38A on CBC, and the CryptoHack padding-oracle challenges. Verify mode and library behaviour against current docs.
:::

@@ crypto-nonce | Nonce and key reuse | 15
A [[nonce]] is a number used once. Reuse it with the same key, and strong modes such as CTR and GCM leak plaintext and, worse, let an attacker forge messages. You saw the one-time-pad reuse idea before; here it is with real AES.

## The problem, and why it matters

Stream-like modes turn a block cipher into a keystream and XOR it with the plaintext. The keystream depends only on the key and the nonce. Use the same key and nonce twice, and you XOR two different messages with the **same** keystream. Subtract them (XOR the ciphertexts) and the keystream cancels, leaving `m1 XOR m2`. Know or guess one message, and the other falls out. For GCM the damage is worse: nonce reuse also leaks the authentication key, so an attacker can **forge** valid messages. The 2016 "forbidden attack" research found real HTTPS servers reusing GCM nonces.

## How it works inside

```text Two messages, one (key, nonce)
c1 = m1 XOR keystream
c2 = m2 XOR keystream
c1 XOR c2 = m1 XOR m2         (keystream cancels)
```

## Walkthrough on our toy code

Encrypt two transfers with AES-GCM using the **same** nonce, then recover the second from the first:

```text Real output
known plaintext : b'transfer 100 to bob'
recovered m2    : b'transfer 999 to eve'
```

We never had the key. Knowing one plaintext and both ciphertexts, the second message appeared. With GCM, the same mistake also hands over the power to forge new authenticated messages.

## Root cause and the repair

Root cause: **the same key and nonce encrypted two messages.**

```text The repair
- Never reuse a (key, nonce) pair. For GCM, a 96-bit random nonce is safe only if
  you will encrypt few enough messages; a counter that never repeats is safer.
- Rotate keys, and use a fresh random nonce per message, stored or sent alongside.
- Prefer misuse-resistant modes (AES-GCM-SIV) where accidental reuse is survivable.
```

:::fix
- One nonce per key, ever. Use a counter you persist, or a 192-bit random nonce with XChaCha20-Poly1305.
- Consider AES-GCM-SIV, which does not collapse on nonce reuse.
- Never derive a nonce from something that can repeat (a user id, a timestamp with low resolution).
:::

## Detection

```text What the logs show
- two ciphertexts of similar length that share a nonce field
- a nonce value appearing more than once for one key
- GCM tags that verify on messages you did not send (forgery)
```

:::weak
A "random" nonce from a weak or reset source repeats. A virtual machine restored from a snapshot can replay the same nonces. The only safe stance is a nonce that is structurally unable to repeat for a given key.
:::

```quiz
Q: Why does reusing a (key, nonce) pair in CTR or GCM leak plaintext?
- [ ] The key is exposed
- [x] The keystream is identical, so XORing the two ciphertexts cancels it and leaves m1 XOR m2
- [ ] The nonce is the key
- [ ] AES is broken
> Our lab recovered the second transfer from the first with no key.

Q: What extra damage does GCM nonce reuse cause beyond CTR?
- [ ] None
- [x] It can leak the authentication key, letting an attacker forge valid messages
- [ ] It changes the plaintext
- [ ] It speeds decryption
> This is why GCM nonce reuse is called the "forbidden attack".

Q: Which is the safest nonce strategy?
- [ ] A timestamp in seconds
- [x] A counter that never repeats for a given key, or a large random nonce with a misuse-resistant mode
- [ ] The user's id
- [ ] The message length
> Anything that can repeat for one key is unsafe.

Q: Why can a "random" nonce still repeat?
- [ ] Randomness is illegal
- [x] A weak source, a reset, or a restored VM snapshot can produce the same value again
- [ ] Nonces are never random
- [ ] GCM forbids randomness
> Structure that cannot repeat is safer than hoping randomness never collides.

Q: AES-GCM-SIV is notable because:
- [ ] It is faster
- [x] It is misuse-resistant: accidental nonce reuse does not catastrophically break it
- [ ] It needs no key
- [ ] It has no nonce
> It is a good default where reuse is a real risk.
```

:::challenge
Encrypt three messages with AES-CTR and one reused nonce, where you know only the first. Recover as much of the other two as you can using crib-dragging (guessing common words), and explain why a space character XORed with a letter is a giveaway. Then switch to a fresh nonce per message and show the attack fails.
:::

:::sources Prerequisites and sources
Prerequisites: [Symmetric encryption and modes](#l-crypto-sym), [The padding oracle](#l-crypto-padding). About 85 minutes. Sources: NIST SP 800-38D (GCM) on nonce uniqueness, the "forbidden attack" research on repeated GCM nonces, and RFC 8452 (AES-GCM-SIV). Confirm nonce sizes against your library.
:::

@@ crypto-length | Length extension and weak MACs | 15
If a system proves a message is genuine by sending `hash(secret + message)`, an attacker can append to the message and compute a valid hash for the longer version, without knowing the secret. This is a [[length extension]] attack, and it is why you use HMAC.

## The problem, and why it matters

Hashes in the MD5 and SHA-2 family (MD5, SHA-1, SHA-256) are built by processing the message in blocks, carrying a running state, and outputting that state at the end. The crucial point: **the final hash is the internal state.** So an attacker who has `hash(secret + message)` can load it as the state and keep hashing more data, as if continuing the original. Flickr's API was famously broken this way, and the pattern recurs wherever a home-made "signature" is `hash(secret + data)`.

## How it works inside

```text Why the hash can be continued
hash(secret + message) == the internal state after processing
  secret + message + padding
Set the state to that hash, feed "extension", finalise ->
  a valid hash of  secret + message + padding + extension
```

The attacker must know or guess the secret's **length** (to reconstruct the padding), but never its value.

## Walkthrough on our toy code

A server signs `user=guest` as `sha256(secret + data)`. The attacker, knowing only the data, the signature and the secret length, forges a signature for data ending in `&admin=true`. We implemented SHA-256 so it can resume from a published digest, and the forged MAC matches what the server computes:

```text Real output
forged data ends with: &admin=true
forged mac    : fdebed25d6e19b42ee201a59c694032bf7f8ca9cbafac9bbc5732467e8298ef7
server computes: fdebed25d6e19b42ee201a59c694032bf7f8ca9cbafac9bbc5732467e8298ef7
FORGERY ACCEPTED: True
```

The attacker never learned the secret, yet produced a signature the server accepts for a message they chose.

## Root cause and the repair

Root cause: **`hash(secret + message)` exposes the hash's internal structure as if it were a MAC.** It is not one.

```text The repair: use HMAC
HMAC(key, message) = H((key XOR opad) + H((key XOR ipad) + message))
```

The nested construction means the output is not a state you can continue, so appending data does not help.

:::fix
- Never build a MAC as `hash(secret + message)`. Use HMAC-SHA256 (RFC 2104), or a modern MAC such as the one built into AES-GCM or Poly1305.
- If you only need a hash that resists this by design, SHA-3 (Keccak) is not length-extendable, but HMAC is still the standard answer for authentication.
- Compare MACs in constant time.
:::

## Detection

```text What the logs show
- a request whose signed data ends in an unexpected appended parameter
- the same prefix as a legitimate request with extra bytes and a new valid MAC
- custom signature schemes described as hash(secret + data) in code review
```

:::weak
Putting the secret at the end (`hash(message + secret)`) avoids length extension but has its own weaknesses and still is not a real MAC. Do not invent MAC constructions; use HMAC.
:::

```quiz
Q: What does a length extension attack let an attacker do?
- [ ] Read the secret
- [x] Append data and compute a valid hash(secret + message + padding + extension) without the secret
- [ ] Reverse the hash
- [ ] Change the key
> Our lab forged a signature ending in &admin=true with no knowledge of the secret.

Q: Why is it possible for MD5/SHA-1/SHA-256?
- [ ] They are encrypted
- [x] The final digest is the internal state, which an attacker can load and continue hashing from
- [ ] They use no padding
- [ ] They are too short
> The construction outputs the state, so hashing can resume.

Q: What must the attacker know about the secret?
- [ ] Its value
- [x] Only its length, to reconstruct the padding
- [ ] Its hash
- [ ] Nothing at all
> The length determines the glue padding; the value is never needed.

Q: What is the correct fix?
- [ ] A longer secret
- [x] Use HMAC, whose nested construction is not a continuable state
- [ ] Hash twice with the same method
- [ ] Hide the signature
> HMAC-SHA256 is the standard keyed MAC.

Q: SHA-3 differs here because:
- [ ] It is faster
- [x] Its sponge construction is not length-extendable by design
- [ ] It has no output
- [ ] It needs no key
> Even so, HMAC remains the standard answer for message authentication.
```

:::challenge
Take the toy server and add a second parameter the attacker would like to flip. Forge a signature for the extended message using a secret length you do not know by trying lengths 8 through 32 until one is accepted. Then switch the server to HMAC-SHA256 and show every forged length now fails.
:::

:::sources Prerequisites and sources
Prerequisites: [Hashing and why it is not encryption](#l-crypto-hash). About 85 minutes. Sources: RFC 2104 (HMAC), the Merkle-Damgard construction description for SHA-2, and the hashpump tool for practice. SHA-3's resistance is in NIST FIPS 202.
:::

@@ crypto-rsa | Attacking weak RSA | 15
[[RSA]] is sound when used correctly. Most real breaks come from bad choices around it: primes that are too close, a tiny public exponent, a shared modulus, or no padding. You met RSA's maths; here you break weak instances.

## The problem, and why it matters

RSA's security rests on factoring a large `n = p * q` being hard. It is hard only when `p` and `q` are chosen well. When they are not, factoring is easy and the private key falls out. The 2012 "Ron was wrong, Whit is right" study and the 2017 ROCA flaw (CVE-2017-15361, in a widely used smartcard library) both found huge numbers of real keys that were factorable because of poor prime generation.

## How it works inside: primes too close

If `p` and `q` are close together, `n` is just below `((p+q)/2)^2`. **Fermat's method** tries `a` from `ceil(sqrt(n))` upward, checking whether `a^2 - n` is a perfect square `b^2`; then `n = (a-b)(a+b)`. When the primes are close, it finds them in a handful of steps.

```text Real output from our weak key
primes were close; gap q-p = 203428
Fermat factored n in a handful of steps: True
recovered plaintext: b'topsecret'
```

We factored a 1024-bit modulus and decrypted the message because the two primes were only a few hundred thousand apart, instead of random across 512 bits.

## Other classic weaknesses

- **Tiny exponent, no padding.** With `e = 3` and a small message, `c = m^3` may be less than `n`, so `m` is just the ordinary cube root of `c`. Proper padding (OAEP) prevents this.
- **Shared modulus.** Two users with the same `n` but different `e` let either recover the other's key. Never share `n`.
- **Common modulus / same message, two exponents.** If the same message is sent to two keys with coprime exponents, it can be recovered without factoring.
- **Low private exponent.** A small `d` (chosen for speed) is recoverable by Wiener's attack.

## Root cause and the repair

Root cause: **weak parameters or missing padding, not RSA itself.**

:::fix
- Use a vetted library's key generation; never roll your own prime selection.
- 2048-bit minimum (3072+ for long-term), with properly random, well-separated primes.
- Always use OAEP padding for encryption and PSS for signatures; never "textbook" RSA.
- Prefer modern schemes (elliptic-curve, or hybrid encryption) for new systems.
:::

## Detection

```text What the logs show
- keys that fail a batch-GCD check against a corpus (shared factors)
- certificates with suspiciously structured moduli (the ROCA fingerprint)
- RSA used without OAEP/PSS in code review
```

:::weak
A 1024-bit key is no longer considered safe; "it still works" is not "it is secure". Textbook RSA (no padding) is broken in many ways even with strong primes. The key size is only one of several things that must be right.
:::

```quiz
Q: RSA's security depends on:
- [ ] The key being secret only
- [x] Factoring n = p*q being hard, which requires well-chosen primes
- [ ] The message being short
- [ ] Using e = 3
> Poor prime choice makes factoring easy and the private key recoverable.

Q: When does Fermat's factorisation break a key quickly?
- [ ] When n is small
- [x] When p and q are close together
- [ ] When e is large
- [ ] When the message is padded
> Our lab factored n in a few steps because the gap was tiny.

Q: Why is textbook RSA with e=3 and a small message dangerous?
- [ ] e must be even
- [x] c = m^3 can be less than n, so m is just the integer cube root of c
- [ ] It is too slow
- [ ] It needs two keys
> OAEP padding prevents this.

Q: What must you never do with RSA moduli?
- [ ] Make them 2048-bit
- [x] Share one modulus n between users
- [ ] Use OAEP
- [ ] Use PSS for signatures
> Shared or common moduli enable recovery without factoring.

Q: The real lesson of weak-RSA attacks is:
- [ ] RSA is broken
- [x] RSA is fine, but parameters and padding must be correct; use a vetted library and OAEP/PSS
- [ ] Always use e = 3
- [ ] 1024 bits is enough
> The breaks come from misuse, not the algorithm.
```

:::challenge
Generate an RSA key with e=3 and encrypt a short message with no padding, then recover it by taking an integer cube root. Separately, generate a key with two close primes and factor it with Fermat's method, printing the number of steps. Explain which single library setting would have prevented each.
:::

:::sources Prerequisites and sources
Prerequisites: [Public-key cryptography](#l-crypto-pub). About 90 minutes. Sources: NIST SP 800-56B on RSA key requirements, the ROCA advisory (CVE-2017-15361), and the RsaCtfTool project for practice. Use a vetted library's key generation in production.
:::

@@ crypto-timing | Timing side channels | 14
A program can leak a secret not through what it returns, but through **how long it takes**. A comparison that stops at the first wrong byte reveals, by its timing, how many leading bytes were right. This is a [[side channel]], and it defeats otherwise-correct cryptography.

## The problem, and why it matters

Many checks compare a user-supplied value to a secret: a password hash, an API token, a MAC. The obvious comparison returns as soon as two bytes differ. That early exit means a guess with more correct leading bytes takes measurably longer. An attacker who can time the response recovers the secret one byte at a time. Timing attacks have broken real MAC checks and key comparisons; the defence, constant-time comparison, is now standard in good libraries.

## How it works inside

```text Early-return compare
for x, y in zip(guess, secret):
    if x != y: return False   # stops here on the first mismatch
```

The more leading bytes match, the further the loop runs before returning, so the longer it takes.

## Walkthrough on our toy code

We compared guesses to a secret with an early-return function (with the per-byte work exaggerated so the effect is visible without specialist equipment), and timed each:

```text Real output
guess 'xxxxxx':   0.00 ms  (no leading bytes correct)
guess 's3xxxx':   1.24 ms  (two leading bytes correct)
guess 's3cr3x':   3.12 ms  (five leading bytes correct)
```

The time climbs with the number of correct leading characters. An attacker tries each first byte, keeps the slowest, then moves to the second, and so on, turning an impossible guess into a short search.

## Root cause and the repair

Root cause: **the comparison's running time depended on the secret.** Make it constant.

```python The repair: constant-time compare
import hmac
hmac.compare_digest(user_value, secret)   # always examines every byte
```

A constant-time compare looks at every byte regardless of where the first difference is, so the time carries no information.

:::fix
- Use a constant-time comparison for secrets: `hmac.compare_digest` (Python), `crypto.timingSafeEqual` (Node), `subtle.ConstantTimeCompare` (Go).
- Do not branch or return early on secret-dependent data.
- Be aware that caches and branch prediction leak too; real-world timing side channels (like the ones behind some CPU vulnerabilities) go deeper, but the application-level rule above removes the common case.
:::

## Detection

```text What the logs show
- many near-identical requests from one client, differing by one byte
- response times that cluster by the length of the matching prefix
- a slow trickle of tokens or MACs being guessed position by position
```

:::weak
Network jitter hides small timing differences, so attackers average many samples to recover the signal; "it is too noisy to measure" is not a defence. Adding a random delay does not fix it either, because averaging removes random noise. Only a comparison whose time does not depend on the secret is safe.
:::

```quiz
Q: What does an early-return comparison leak?
- [ ] The whole secret at once
- [x] How many leading bytes of a guess are correct, through the time taken
- [ ] The key length only
- [ ] Nothing
> More correct leading bytes means a longer compare, as our timings showed.

Q: What is the fix?
- [ ] A longer secret
- [x] A constant-time comparison that always examines every byte
- [ ] A random delay
- [ ] Hiding the response
> hmac.compare_digest and equivalents do this.

Q: Why does adding a random delay not help?
- [ ] It slows the server
- [x] Averaging many samples removes random noise and recovers the timing signal
- [ ] Delays are illegal
- [ ] It changes the secret
> Random noise averages out; secret-dependent timing does not.

Q: Why is "too noisy to measure over a network" a weak defence?
- [ ] It is a strong defence
- [x] Attackers average many requests to pull the small signal out of the noise
- [ ] Networks have no jitter
- [ ] Timing cannot cross a network
> Enough samples reveal differences far smaller than the jitter.

Q: Constant-time comparison works because:
- [ ] It is faster
- [x] Its running time does not depend on the secret, so the timing carries no information
- [ ] It encrypts the comparison
- [ ] It returns early safely
> No secret-dependent branch means no leak.
```

:::challenge
Measure the timing difference between `==` and `hmac.compare_digest` on a 32-byte token over many samples, and plot how many samples you need to distinguish a one-byte-correct guess from a zero-byte-correct guess. Then describe one place in a web app (token check, password compare, MAC verify) where you would apply the constant-time fix.
:::

:::sources Prerequisites and sources
Prerequisites: [Hashing and why it is not encryption](#l-crypto-hash). About 75 minutes. Sources: the documentation for `hmac.compare_digest`, `crypto.timingSafeEqual` and `subtle.ConstantTimeCompare`, and Paul Kocher's original timing-attack paper (1996). CPU-level side channels are a deeper topic in the systems module.
:::
