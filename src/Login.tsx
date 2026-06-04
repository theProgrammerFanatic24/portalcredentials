import './App.css'

function Login() {
  return (
    <>
      <form method='post'>
        <label className='Username'>Username</label>
        <input type='text' name='username'required></input>
        <label className='Password' >Password</label>
        <input type='password'name='password'required></input>
        <button type='submit' formAction={"/maininterface"}>Submit</button>
      </form>

      <h3>Don't have an account?</h3>
      <a href="/register">Click me to Register for one.</a>
    </>
  )
}

export default Login
