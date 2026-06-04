import './App.css'

function insertDB() {
  const file = document.getElementById("upload") as HTMLInputElement
  if (!file.files) {
    return
  }
  let fileList = file.files[0];
  let payload =  new FormData();
  payload.append("upload",fileList);
  fetch("/import",{method:"POST",body:payload})
}

//Not Correct, Fix logic
function SendEmail() {
fetch("/sendemail",{method:"POST"})
  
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

      <button type='button' onClick={SendEmail}>Send Emails</button>
    </>
  )
}

export default VerifiedLogin
