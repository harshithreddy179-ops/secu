@@ crypto-words | Encoding, hashing and encryption | 10
Three different tools get mixed up all the time, and mixing them up causes real breaches. The quickest way to tell them apart is to ask: can it be undone, and what do you need to undo it?

| | Can you undo it? | What you need | Purpose |
|---|---|---|---|
| [[Encoding]] | Yes | Nothing | Fit data into a format |
| [[hash\|Hashing]] | No | It cannot be reversed | Fingerprint data |
| [[Encryption]] | Yes | The key | Keep data secret |

## Encoding

Base64 writes any bytes using letters, digits, `+` and `/`. It often ends with one or two `=` signs. Hexadecimal writes each byte as two characters. URL encoding turns a space into `%20`.

None of these keep a secret. If a "token" says `YWRtaW46dHJ1ZQ==`, anyone can turn it back into `admin:true`, change it, and encode it again.

## Hashing

A hash function turns any input into a short fingerprint of fixed size. SHA-256 always gives 256 bits, for one letter or a whole film. A good one has three properties:

- The same input always gives the same output.
- One changed bit gives a completely different output.
- Nobody can practically find two inputs with the same output, or run it backwards.

MD5 and SHA-1 are broken for the third point. People have built different files with the same hash. Do not use them for security.

You cannot *reverse* a hash, but you can **guess**: hash many likely inputs and compare. That is why passwords need special treatment, as you will see soon.

## Encryption

Encryption scrambles data with a key. With the key you get it back. Without it, you should learn nothing except roughly how long it was.

:::worked Which tool for which job?
- Send a picture inside JSON: **encode** it.
- Check that a download was not damaged: **hash** it.
- Store a customer's tax number that you need to print later: **encrypt** it.
- Store a password: **hash** it, with a slow, salted function made for passwords. You never need it back.
:::

:::spot
Say these out loud and see if they make sense. "The password is encrypted with MD5" is wrong, because MD5 is a hash, and a broken one. "It is secure because it is Base64" is wrong, because there is no key. When someone uses the wrong word, look closely at what the code does.
:::

:::fix
Use well-known libraries and current functions: SHA-256 or better for fingerprints, authenticated encryption for secrets, Argon2id for passwords. Never invent your own. If a value must not be changed by the user, sign it or keep it on the server. Do not only encode it.
:::

:::try
Open [Tools](#tools) and decode `c2hlYXJsaW5l`. Then encode your own name. Notice that nobody asked you for a key.
:::

```quiz
Q: A cookie contains "cm9sZT11c2Vy". What is it most likely?
- [x] Encoded text that you can read and change
- [ ] An encrypted value
- [ ] A SHA-256 hash
> It is Base64 for role=user. If the server trusts it, you can send role=admin.

Q: Why is encryption the wrong tool for storing passwords?
- [ ] It is too slow
- [ ] It makes them longer
- [x] Whoever gets the key gets every password back
> You never need to read a password again. You only need to check it, and a one-way function does that.
```

@@ crypto-sym | One shared key | 11
In **symmetric** encryption, the same key locks and unlocks. It is fast, and it protects nearly everything: disks, messages, web traffic. The standard cipher is [[AES]].

## Blocks and modes

AES scrambles exactly 16 bytes at a time. Real data is longer, so you need a **mode**: a recipe for using it again and again.

| Mode | How it works | Verdict |
|---|---|---|
| ECB | Each block on its own | Never. Equal blocks look equal |
| CBC | Each block is mixed with the one before | Hides patterns, but does not notice changes |
| CTR | Makes a stream of random-looking bytes and XORs it with the data | Fast, but does not notice changes |
| GCM | CTR plus a tag that proves nothing was changed | The usual choice |

ChaCha20-Poly1305 is another good choice. It does the same job as AES-GCM and is quick on phones.

## Hiding is not enough

Suppose an attacker cannot read your message, but can flip bits in it. In CTR mode, flipping a bit in the scrambled text flips **the same bit** in the message. "Pay 100" can become "Pay 900" without knowing the key.

So use **authenticated encryption**, which adds a tag. If anything was altered, decryption fails and gives you nothing. GCM and ChaCha20-Poly1305 both do this.

## The number used once

These modes need a [[nonce]], a value that is different for every message under the same key. It is not secret. It must only never repeat.

:::worked What goes wrong when a nonce repeats
CTR and GCM make a stream of bytes from the key and the nonce, and [[XOR]] it with your message. Same key and same nonce means the same stream.

```text
C1 = M1 xor S
C2 = M2 xor S
C1 xor C2 = M1 xor M2      the stream S disappears
```

Now the attacker has the two messages mixed with each other and no key in the way. If they know or guess part of one, they get that part of the other. With GCM it is worse: they can also learn how to forge tags.
:::

:::spot
- `AES/ECB` anywhere. In Java, plain `"AES"` usually means ECB.
- A nonce or IV that is fixed in the code, or all zeros.
- Encryption with no tag, and no separate check of integrity.
- A key typed into the source, or made directly from a short password.
:::

:::fix
Use a library with a high-level function, such as libsodium's `secretbox`, or your platform's AES-GCM with a fresh random 12-byte nonce for every message. Keep keys in a key store, not in code. If you must make a key from a password, use Argon2id for it. Plan how you will change a key **before** you need to.
:::

:::try
Step 5 of the [Broken crypto lab](#lab-crypto) encrypts a picture with ECB. You will see why nobody should use it.
:::

```quiz
Q: What does authenticated encryption add?
- [ ] A longer key
- [x] Proof that the data was not changed
- [ ] Faster speed
> It adds a tag. If one bit was altered, decryption refuses.

Q: What is the rule for a nonce?
- [ ] It must be kept secret
- [ ] It must be the same on both sides forever
- [x] It must never be used twice with the same key
> It can travel in the open next to the message. Repeating it is what breaks things.
```

@@ crypto-pub | Public and private keys | 12
Symmetric encryption has one problem: how do two people who have never met agree on a key, when everyone can hear them? The answer is one of the great ideas of the last century: use two keys.

## A pair of keys

Each person has a **public key**, which anyone may know, and a **private key**, which never leaves them. They are linked by maths that is easy in one direction and very hard in the other.

- **Encrypt** with someone's public key, and only their private key can open it.
- **Sign** with your private key, and anyone can check it with your public key.

Signing gives proof of who wrote something and that nobody changed it. Software updates, [[certificate|certificates]] and Git commits all use it.

## RSA in small numbers

[[RSA]] rests on one fact: multiplying two primes is easy, and splitting the result is hard.

:::worked A toy key
```text
p = 47, q = 59             two secret primes
n = p x q = 2773           public
phi = 46 x 58 = 2668       secret
e = 17                     public
d = 157                    private, because 17 x 157 = 2669 = 2668 + 1

encrypt:  c = m^17  mod 2773
decrypt:  m = c^157 mod 2773
```

Anyone who can split 2773 can work out `phi` and then `d`. You will do exactly that in the lab. A real `n` has 2048 bits or more, over 600 digits. No known method can split one of those in a useful time on today's computers.
:::

Newer systems use **elliptic curves**, which give the same strength with much shorter keys. Ed25519 for signing and X25519 for agreeing on keys are good modern choices.

## Agreeing on a secret in public

**Diffie-Hellman** lets two people each send one public value and end up with the same secret, which a listener cannot work out. TLS does this for every connection with fresh values, then switches to fast symmetric encryption. Because the values are thrown away, stealing the server's key next year does not open today's recorded traffic. This is called **forward secrecy**.

## Who does this key belong to?

Maths cannot tell you *whose* public key you received. If someone in the middle swaps it for their own, everything still works, for them. Certificates solve this: an authority that your browser already trusts signs a statement that says "this key belongs to example.com".

:::spot
- Code that switches off certificate checks: `verify=False` or `rejectUnauthorized: false`. This removes the protection against someone in the middle.
- Private keys in a Git repository.
- RSA keys under 2048 bits.
- RSA used with no padding, or "textbook RSA".
:::

:::fix
Let TLS libraries do the work and leave certificate checks on. For a private service, add your own authority to the trusted list. Never switch the check off. Use RSA with OAEP padding for encryption and PSS for signatures, or use Ed25519. If a private key was ever pushed to a repository, replace it. Deleting the file leaves it in the history.
:::

:::try
Steps 3 and 4 of the [Broken crypto lab](#lab-crypto) let you break the toy key above with a calculator.
:::

```quiz
Q: You want to prove that you wrote a file. What do you do?
- [ ] Encrypt it with your public key
- [x] Sign it with your private key
- [ ] Publish your private key
> Only you can sign with your private key, and everyone can check it with the public one.

Q: What does "verify=False" do to an HTTPS connection?
- [ ] Turns off encryption
- [ ] Makes it faster and just as safe
- [x] Accepts any certificate, so someone in the middle can pose as the server
> The traffic is still encrypted, but maybe to the wrong person.
```

@@ crypto-pass | Storing passwords | 12
Assume that one day your user table will be stolen. How you store passwords decides whether that is a bad day or a disaster, because people reuse passwords on their email and their bank.

## The thief's arithmetic

With a stolen table, there is no login page and no lockout. The thief guesses on their own machines, as fast as the hash allows. A fast hash such as SHA-256 is built for speed, and graphics cards run it billions of times a second.

So there are two defences: make each guess **unique to one user**, and make each guess **slow**.

## Salt

A [[salt]] is a random value stored next to each hash and mixed in. It is not a secret. It does two things. Two users with the same password get different hashes. And tables worked out in advance become useless, because the thief must start again for every user.

## Slow on purpose

Password hashes have a cost that you can turn up.

| Function | Status in the OWASP guide |
|---|---|
| [[Argon2id]] | First choice. At least 19 MiB of memory, 2 iterations, 1 degree of parallelism |
| scrypt | If Argon2id is not available |
| bcrypt | For older systems. Work factor 10 or more, and note its limit of 72 bytes |
| PBKDF2 | When FIPS-140 rules apply. 600,000 iterations or more with HMAC-SHA-256 |
| SHA-256, MD5 | Never on their own for passwords |

Argon2id also needs memory for each guess. A graphics card has thousands of small cores and not enough memory to feed them all.

:::worked What cost buys
All 8-character passwords from `a-z` and `0-9` come to about 2.8 trillion.

- At 10 billion guesses a second: under 5 minutes.
- At 10,000 guesses a second: about 9 years.

It is the same password and the same thief. Only your choice of function changed. But `password1` falls in the first second either way, because thieves try common passwords first.
:::

:::spot
- The site emails you your old password. It could only do that if it kept it.
- A maximum length of 12, or a ban on some symbols. This hints that something odd happens to the text.
- In code: `md5(password)`, `sha256(password)`, or one salt for everybody.
:::

:::fix
Use a library that makes the salt, stores the settings inside the hash and compares safely:

```python
from argon2 import PasswordHasher

ph = PasswordHasher()
stored = ph.hash(password)      # when signing up
ph.verify(stored, attempt)      # when logging in. Raises an error if wrong
```

Moving from an old hash? Hash again with the new function the next time each user logs in.

On the rules for users: allow long passwords, check new ones against lists of leaked passwords, and do not force changes every 90 days. Current NIST guidance says the same, and asks for at least 15 characters when a password is the only protection. Offer [[passkey|passkeys]] or [[MFA]], which help even when a password leaks.
:::

:::try
The Password maths lab lets you set the cost and watch both sides feel it.
:::

{{lab:passwords}}

```quiz
Q: Does a salt need to be secret?
- [x] No, it only needs to be random and different for each user
- [ ] Yes, or hashing is useless
- [ ] Yes, it is a second password
> It sits beside the hash. Its job is to stop shared work, not to hide.

Q: Why is SHA-256 a poor choice for passwords?
- [ ] It has been reversed
- [ ] Its output is too short
- [x] It is fast, so guesses are cheap
> It is a good hash for files. For passwords, speed helps the thief.
```

@@ crypto-fail | How crypto fails in practice | 11
Almost nobody breaks AES. They go around it. When encryption fails in the real world, the maths is usually fine and the way it was used is not.

## The same mistakes, again and again

**Keys lying about.** The data is encrypted, and the key is in the same repository, or in the same backup. A strong safe with the code written on the door.

**Guessable randomness.** Keys and tokens made with a normal random function, or from the time. If the attacker can guess the start, they can work out the rest.

**Reuse.** One key for everything, or a nonce used twice.

**No integrity.** The data is hidden, but anyone can change it.

**Answers that leak.** The server says "bad padding" for one input and "bad data" for another. From many small differences like this, an attacker can recover a whole message without the key. This is a padding oracle.

**Home-made ciphers.** They look scrambled to the person who wrote them. That is no test at all.

:::worked A cipher with 256 keys
A developer "encrypts" settings by XORing each byte with one secret byte. It looks like nonsense:

```text
16 3e 3e 2f 7b 3a 2f 7b 2f 33 3e
```

But a byte has 256 possible values. Try them all, and keep the result that looks like language. In that text, `7b` appears often. If it is a space (`20`), then the key is `7b xor 20 = 5b`. XOR the first byte: `16 xor 5b = 4d`, which is `M`. The rest falls open: *Meet at the*.

You used no clever maths. You used the fact that language has patterns.
:::

:::spot
Ask six questions of any system that uses encryption.

1. Where is the key, and who can read it?
2. How was it made?
3. What happens on the day it leaks? Can it be changed?
4. Which mode, and where does the nonce come from?
5. What happens if I flip one bit?
6. Does the error message change with my input?
:::

:::fix
- Use a high-level library and its defaults.
- Get randomness from the operating system: `secrets` in Python, `crypto.getRandomValues` in the browser.
- Keep keys in a key manager or secret store, and give each purpose its own.
- Return the same error, in the same time, for every failure.
- Compare secrets with a constant-time function, such as `hmac.compare_digest`.
- Collect less. Data you never stored cannot leak.
:::

:::try
Five small ciphers, from Caesar to AES. You will break the first four and choose a better mode for the last.
:::

{{lab:crypto}}

```quiz
Q: A company encrypts its backups with AES-256. The key is in a text file inside the backup. How strong is this?
- [ ] Very strong, because AES-256 is strong
- [x] Worthless, because the key travels with the data
- [ ] Safe if the file has a dull name
> The strength of the cipher does not matter when the key is attached.

Q: Why is a home-made cipher a bad idea, even if you cannot break it yourself?
- [ ] It is against the law
- [ ] It is always slow
- [x] Not being able to break your own idea proves nothing
> Trusted ciphers have been attacked in public for years by experts, and are still standing.
```
