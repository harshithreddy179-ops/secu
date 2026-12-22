# A stand-in for a cloud metadata service, holding FAKE credentials.
# Real metadata services are reachable only from inside a cloud machine; this
# lets you practise the SSRF and XXE paths with no cloud account and no risk.
from flask import Flask
app = Flask(__name__)

@app.route("/latest/meta-data/iam/security-credentials/webapp")
def creds():
    return '{"AccessKeyId":"AKIAEXAMPLE","SecretAccessKey":"wJalr-EXAMPLE","Token":"FwoGEXAMPLE"}'

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=8099)
