import { drill } from './drill.js';

// Attacking cryptography, three levels. The blind step joins the padding
// oracle with nonce reuse: both are "one leak becomes total".
export default drill([
  {
    level: 'guided', title: 'What the oracle leaks',
    show: [['The server answers only one question about a ciphertext you send', 'padding valid?  true / false']],
    hints: ['You never get the key or the plaintext directly.', 'You only learn one yes/no per try.', 'It tells you whether the padding was valid.'],
    pick: [
      { id: 'pad', text: 'Whether the decrypted padding was valid', right: true, say: 'Right. That single yes/no, repeated, decrypts the whole message.' },
      { id: 'key', text: 'The AES key', say: 'The oracle never reveals the key. It is far more subtle: only a padding yes/no.' },
      { id: 'plain', text: 'The plaintext, directly', say: 'Not directly. You recover it byte by byte from the padding answers.' },
    ],
  },
  {
    level: 'guided', title: 'How many tries per byte',
    hints: ['A byte has 256 possible values.', 'You try each until the padding is valid.', 'Up to 256.'],
    show: [['You force the last byte of the forged previous block', 'try 0x00 .. 0xff until padding is valid']],
    ask: { label: 'At most how many oracle queries does it take to learn one byte?', placeholder: '0', is: '256',
      accept: [/^256$/], not: '1', say: 'Right. Up to 256 tries per byte is the signature of a padding-oracle attack.',
      near: [[/^1$/, 'One try only works if you are lucky. In the worst case you try every value: how many does a byte have?']] },
  },
  {
    level: 'hinted', title: 'The nonce mistake',
    hints: ['The keystream depends only on the key and the nonce.'],
    show: [['Two messages encrypted with AES-GCM', 'same key, SAME nonce for both']],
    pick: [
      { id: 'xor', text: 'XOR the two ciphertexts: the keystream cancels, leaving m1 XOR m2', right: true, say: 'Right. Knowing one message then reveals the other, with no key.' },
      { id: 'brute', text: 'Brute-force the 128-bit key', say: 'No need, and infeasible anyway. The reused nonce makes the keystream cancel when you XOR the ciphertexts.' },
      { id: 'noth', text: 'Nothing; GCM is authenticated', say: 'Authentication does not save you here: a reused nonce leaks plaintext and even the auth key.' },
    ],
  },
  {
    level: 'hinted', title: 'Why hash(secret + data) is not a MAC',
    hints: ['The final hash is the algorithm\'s internal state.'],
    show: [['A server signs with', 'mac = sha256(secret + data)']],
    pick: [
      { id: 'ext', text: 'An attacker can append data and forge a new valid mac without the secret', right: true, say: 'Right: length extension. The digest is a resumable state. Use HMAC instead.' },
      { id: 'safe', text: 'It is secure as long as the secret is long', say: 'Length does not help: the attacker never needs the secret, only its length, to extend the hash.' },
      { id: 'rev', text: 'An attacker can reverse the hash to get the secret', say: 'Not reversal. The attack appends to the message and continues the hash from its published state.' },
    ],
  },
  {
    level: 'blind', title: 'One leak, total break',
    show: [['A token service does two careless things:', 'A) tells you if padding is valid   B) reuses one GCM nonce']],
    hints: [],
    pick: [
      { id: 'both', text: 'Both are the same flaw: a tiny, repeatable leak that recovers the whole secret', right: true, say: 'Right. The padding oracle leaks one bit per query; the reused nonce leaks the keystream. Each small leak, used fully, recovers everything. That is the theme of breaking crypto.' },
      { id: 'a', text: 'Only the padding oracle is exploitable', say: 'Both are. The reused nonce lets you recover a second message from a known first one, with no key.' },
      { id: 'neither', text: 'Neither matters if AES-256 is used', say: 'The cipher strength is irrelevant: both breaks work around the cipher, not through it.' },
    ],
  },
  {
    level: 'blind', title: 'Close every leak', repair: true, hints: [],
    tick: { button: 'Apply the fixes', say: 'Authenticate before decrypting, never reuse a nonce, and use HMAC: each leak is closed at its root.',
      list: [
        { id: 'aead', text: 'Authenticate before decrypting (verify the tag first)', right: true, say: 'Rejects tampered ciphertext before padding is ever examined.' },
        { id: 'nonce', text: 'Use a unique nonce per message (a counter or a large random one)', right: true, say: 'Removes the reused-keystream leak.' },
        { id: 'hmac', text: 'Replace hash(secret+data) with HMAC-SHA256', right: true, say: 'Not length-extendable.' },
        { id: 'ct', text: 'Compare MACs in constant time', right: true, say: 'Closes the timing side channel.' },
        { id: 'quiet', text: 'Hide the padding error message only', say: 'Timing and status still answer the oracle. You must authenticate before decrypting.' },
        { id: 'big', text: 'Switch to a 4096-bit RSA key for everything', say: 'Key size does not fix a padding oracle, a reused nonce or a weak MAC. It is the wrong tool.' },
      ] },
  },
]);
