@@ code-python | Python for small jobs | 13
You do not need to be a software engineer to work in security. You do need to automate dull work and read other people's code. Python is the usual choice, and if you know a little C++ you will find it short.

## The differences from C++

There are no braces and no type declarations. Indentation marks the block.

```python
ports = [22, 80, 443]          # a list, like a vector
names = {22: "ssh", 80: "http"} # a dictionary, like a map

for p in ports:
    label = names.get(p, "unknown")
    print(f"{p} is {label}")
```

The `f"..."` string puts values in place of the braces. `.get(p, "unknown")` gives a default when the key is missing.

## Reading a log

Most small tools have the same shape: read lines, pick something out, count it, print the result.

```python Count failed logins by address
import re
from collections import Counter

fails = Counter()
with open("auth.log") as f:
    for line in f:
        m = re.search(r"Failed password for .* from (\S+)", line)
        if m:
            fails[m.group(1)] += 1

for ip, n in fails.most_common(5):
    print(n, ip)
```

`re` is for **regular expressions**, patterns that match text. `\S+` means "one or more characters that are not a space". The round brackets keep that part, and `m.group(1)` gives it back.

## Talking to a website

The `requests` library sends HTTP. Point it at your own target only.

```python
import requests

r = requests.get("http://127.0.0.1:3000/", timeout=5)
print(r.status_code)
print(r.headers.get("Content-Security-Policy", "no CSP"))
```

:::worked Bytes and text are different things
Python keeps text (`str`) and raw data (`bytes`) apart. Networks and files carry bytes.

```python
data = "key".encode()           # b'key'
print(data.hex())               # 6b6579
print(bytes([b ^ 0x5b for b in data]))  # XOR each byte
```

If you see `TypeError: a bytes-like object is required, not 'str'`, you forgot to encode or decode.
:::

:::spot Dangerous lines in Python
| Line | Why |
|---|---|
| `eval(text)`, `exec(text)` | Runs text as code |
| `pickle.loads(data)` | Can run code while loading |
| `subprocess.run(cmd, shell=True)` | A shell reads the whole string |
| `yaml.load(text, Loader=yaml.Loader)` | Can build any object |
| `random` for tokens | Predictable |
:::

:::fix
Use `json.loads` for data and `yaml.safe_load` for YAML. Pass a list to `subprocess.run(["ping", "-c", "1", host])`. Use the `secrets` module for tokens. Always give network calls a `timeout`. Keep passwords and keys out of the code, in environment variables or a secret store.
:::

:::try
Copy the log counter and change it to count **user names** in place of addresses. You need to move the brackets in the pattern. If you have no log, write four fake lines in a file yourself.
:::

```quiz
Q: Which line is safe for making a password reset token?
- [ ] random.randint(100000, 999999)
- [ ] hash(time.time())
- [x] secrets.token_urlsafe(32)
> The secrets module uses the operating system's secure source of randomness. The other two can be guessed.

Q: Why is shell=True risky with input from a user?
- [x] The shell gives meaning to characters such as ; and |
- [ ] It is slower
- [ ] It only works on Windows
> Someone can end your command and start their own.
```

@@ code-sql | SQL in one lesson | 11
Most applications keep their data in a database and ask for it in a language called [[SQL]]. You need enough to read a query and to see what happens when someone bends it.

## Tables

A table is like a spreadsheet. Columns have names, and each row is one thing.

| id | name | role | city |
|---|---|---|---|
| 1 | admin | admin | Pune |
| 2 | asha | customer | Kochi |
| 3 | ben | customer | Pune |

## Asking questions

```sql
SELECT name, city FROM users WHERE city = 'Pune';
```

`SELECT` picks columns, `FROM` picks the table and `WHERE` keeps rows for which the test is true. Text goes in **single quotes**. Remember that, because the next module depends on it.

```sql
-- text that contains "sh"
SELECT name FROM users WHERE name LIKE '%sh%';
-- newest first, only ten
SELECT id, name FROM users ORDER BY id DESC LIMIT 10;
-- two tables joined by a shared number
SELECT users.name, orders.total
FROM orders JOIN users ON users.id = orders.user_id;
```

`UNION` puts the rows of one `SELECT` under another. Both must have the same number of columns. `--` starts a comment: the database ignores the rest of the line.

:::worked How WHERE decides
The database goes row by row and asks: is this true?

`WHERE role = 'admin' AND city = 'Pune'` is true for row 1 only.

`WHERE role = 'admin' OR 1 = 1` is true for **every** row, because 1 always equals 1. An `OR` with something that is always true switches the filter off.

`AND` is worked out before `OR`. So `a AND b OR c` means `(a AND b) OR c`.
:::

## Changing data

`INSERT` adds, `UPDATE` changes and `DELETE` removes. An `UPDATE` with no `WHERE` changes **every** row. People have learned this on a live system. Run a `SELECT` with the same `WHERE` first and look at what comes back.

:::spot
In code, look for SQL that is built by joining strings:

```python
query = "SELECT * FROM users WHERE name = '" + name + "'"
```

If `name` comes from outside, whoever sends it helps to write the query.
:::

:::fix
Send the query and the values separately. This is a [[parameterised query]].

```python
cur.execute("SELECT * FROM users WHERE name = ?", (name,))
```

The mark differs between libraries (`?`, `%s`, `$1`, `:name`), but the idea is the same. Also give the application a database account with few rights. A page that only shows products has no need to delete users.
:::

:::try
Using the small table above, write down which rows come back:

1. `WHERE city = 'Pune' AND role = 'customer'`
2. `WHERE city = 'Kochi' OR role = 'admin'`
3. `WHERE name = '' OR 1 = 1`

The answers are ben; admin and asha; everyone.
:::

```quiz
Q: What does "WHERE id = 5 OR 1 = 1" return?
- [ ] The row with id 5
- [x] Every row
- [ ] An error
> 1 = 1 is true for each row, so the whole test is true for each row.

Q: What must match between two SELECTs joined by UNION?
- [ ] The table names
- [ ] The column names
- [x] The number of columns
> Many databases also want matching types. Names do not matter.
```

@@ code-reading | Reading code from source to sink | 13
You will read much more code than you write. The good news is that you do not have to understand all of it. Security reading has a method: follow the data.

## Source and sink

A [[source]] is where outside data enters. A [[sink]] is where data does something powerful. A bug is often a path from one to the other with no proper check on the way.

| Sources | Sinks |
|---|---|
| URL, form fields, JSON body | Database query |
| Headers and cookies | Shell command |
| Uploaded files and their names | HTML page |
| Data from another service | File path |
| Rows that users wrote earlier | Address the server will fetch |

The last source is easy to forget. Text in your own database is not safe just because it is yours. Somebody typed it.

:::worked Follow one value
```javascript
app.get("/export", requireLogin, (req, res) => {
  const name = req.query.file;              // 1. source
  const full = path.join("/srv/exports", name); // 2. joined
  if (!name.endsWith(".csv")) return res.sendStatus(400); // 3. check
  res.sendFile(full);                       // 4. sink
});
```

1. `name` is whatever the visitor sends.
2. It becomes part of a path. `path.join` also resolves `..`, so it can climb out.
3. There is a check, but it only looks at the ending. `../reports/salaries.csv` passes.
4. The file is sent.

There is a check, and it is the wrong check. This is far more common than no check at all.

There is a second question: does `requireLogin` mean that this user may read **this** export? Nothing here asks.
:::

## Two directions

**From the sink back.** Search for dangerous functions, then ask where each value came from. This is quick, and good for large code.

```bash
grep -rnE "innerHTML|eval\(|exec\(|shell=True|\.query\(" src/
```

**From the source forward.** Take one request handler and follow each input to its end. This is slower, but it finds missing checks, which no search can show you.

:::spot Questions for every handler
1. Who can call this?
2. Does it check that this user may touch **this** record?
3. Which inputs does it take, and what is the strangest value for each?
4. Where does each value end up?
5. What happens when something fails? Does it refuse, or carry on?
:::

:::fix
Put the check as close to the sink as you can, and use the tool made for that sink: a parameterised query for SQL, output encoding for HTML, a resolved and checked path for files, an argument list for commands. Then write a test that sends the bad value, so that the bug cannot come back quietly.
:::

:::try
Ten snippets in four languages. You do not need to know them all. Follow the data.
:::

{{lab:spot}}

```quiz
Q: A comment was saved last week and is shown on a page today. Is it a source?
- [ ] No, it comes from our own database
- [x] Yes, a user wrote it
> The database only stored it. It is still outside data, and it must be encoded when it is shown.

Q: What is the best way to find a missing permission check?
- [ ] Search for the word "eval"
- [ ] Read only the comments
- [x] Follow each request handler and ask who may do this
> You cannot search for something that is not there. You have to ask the question.
```
