import './App.css'

function insertDB() {
  const file = document.getElementById("upload") as HTMLInputElement
  if (!file.files) {
    return
  }
  let fileList = file.files[0];
  let payload = new FormData();
  payload.append("upload", fileList);
  fetch("/import", { method: "POST", body: payload })
}

function SendEmail() {
  const campus = (document.getElementById("campus") as HTMLSelectElement).value
  fetch("/sendemail", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ campus })
  })
}

function VerifiedLogin() {

  return (
    <>
      <h2>
        Using the button below, upload the file you received from entra to securely email the users their credentials
      </h2>

      <label htmlFor='upload'>Upload</label>
      <input id='upload' type='file' />

      <button type='button' onClick={insertDB}>Import File</button>

      <label htmlFor='campus'>Campus</label>
      <select id='campus' defaultValue='Brooklyn'>
        <option value='Brooklyn'>Brooklyn</option>
        <option value='Bloomfield'>Bloomfield</option>
      </select>

      <button type='button' onClick={SendEmail}>Send Emails</button>
    </>
  )
}

export default VerifiedLogin
