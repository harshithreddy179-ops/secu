import { drill } from './drill.js';

// Advanced web state, three levels. The blind step joins access control and
// prototype pollution: when you cannot forge the role, poison the prototype.
export default drill([
  {
    level: 'guided', title: 'Forge a pass with no signature',
    show: [['A server that honours the token\'s own alg header', 'verify(token)  // reads alg from the token']],
    hints: ['Some servers accept a token that says it needs no signature.', 'Set the alg field to a three-letter word.', 'The value is "none".'],
    ask: { label: 'What alg value makes a careless server skip the signature check?', placeholder: '', is: 'none',
      accept: [/^none$/i], not: 'HS256', say: 'Right. With alg:none a server that trusts the header accepts an unsigned, forged token.' },
  },
  {
    level: 'guided', title: 'Reach the shared parent',
    show: [['A merge copies your JSON onto an object', 'merge(obj, JSON.parse(body))']],
    hints: ['One special key does not set a normal property.', 'It points at the object every object inherits from.', 'It is written __proto__.'],
    ask: { label: 'Which key, placed in your JSON, writes to every object at once?', placeholder: '', is: '__proto__',
      accept: [/^__proto__$/, /proto/], not: 'isAdmin', say: 'Right. __proto__ reaches the shared prototype, so the property lands on every object.' },
  },
  {
    level: 'hinted', title: 'Close the race',
    hints: ['The gap is between the check and the update.'],
    show: [['A one-use voucher, redeemed 20 times by 20 parallel requests', 'if uses_left>0: ...later... uses_left-=1']],
    pick: [
      { id: 'atomic', text: 'One statement that checks and decrements together', code: 'UPDATE ... SET uses_left=uses_left-1 WHERE id=? AND uses_left>0', right: true, say: 'Right. The database applies it atomically; the second request affects zero rows.' },
      { id: 'twice', text: 'Check uses_left twice in the application', say: 'Two checks still have a gap before the write. Another request fits between them.' },
      { id: 'cache', text: 'Put a cache in front of the check', say: 'A cache can serve the same stale "available" value to many requests, making the race worse.' },
    ],
  },
  {
    level: 'hinted', title: 'Why everyone got the payload',
    hints: ['The cache serves one stored copy to all, under a key.'],
    show: [['An attacker header was reflected into the page, and the page was cached', 'X-Forwarded-Host: evil.example']],
    pick: [
      { id: 'unkeyed', text: 'The header changed the response but was not part of the cache key', right: true, say: 'Right. An unkeyed input that changes the response poisons the copy served to everyone.' },
      { id: 'https', text: 'The site used HTTPS', say: 'HTTPS protects the connection; it has nothing to do with what the cache stores.' },
      { id: 'big', text: 'The response was too large to cache', say: 'Size is not the issue; the unkeyed header is.' },
    ],
  },
  {
    level: 'blind', title: 'When you cannot forge the role',
    show: [['The key is strong now, so role stays "user". But the admin check also reads a property:', 'if (token.role==="admin" || user.isAdmin) grantAdmin()']],
    ask: { label: 'What single JSON key in the profile-update body makes user.isAdmin true for everyone?', placeholder: '', is: '__proto__',
      accept: [/^__proto__$/, /proto/], not: 'role', say: 'Right: you cannot forge the role, but {"__proto__":{"isAdmin":true}} pollutes the prototype so every object, including user, reports isAdmin. Two weaknesses, one chain.',
      near: [[/role|admin/, 'The strong key means you cannot set role. Look at the other half of the check: user.isAdmin, and how a merge could set it on every object.']] },
  },
  {
    level: 'blind', title: 'Shut every door', repair: true, hints: [],
    tick: { button: 'Apply the fixes', say: 'Pinned algorithms, guarded merges, atomic updates and a correct cache key: each hole is closed at its root.',
      list: [
        { id: 'alg', text: 'Fix the accepted JWT algorithm in code and use a strong key', right: true, say: 'Ends the alg:none and weak-secret forgeries.' },
        { id: 'guard', text: 'Skip __proto__, constructor and prototype in merges (or use Map)', right: true, say: 'Stops the prototype pollution.' },
        { id: 'atomicfix', text: 'Make check-and-update one atomic database statement', right: true, say: 'Closes the race.' },
        { id: 'key', text: 'Put every input that changes a response into the cache key', right: true, say: 'Stops the cache poisoning.' },
        { id: 'obf', text: 'Obfuscate the client JavaScript', say: 'Obfuscation hides nothing an attacker needs; the server-side bugs remain.' },
        { id: 'len', text: 'Reject any request body over 1 KB', say: 'A size limit stops none of these; the payloads are tiny.' },
      ] },
  },
]);
