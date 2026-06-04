import './App.css'

function Register() {
  return (
    <>
      <h2>Create an Account</h2>

      <label>Username</label>
      <input type="text" name="username" />

      <label>Password</label>
      <input type="password" name="password" />

      <label>Confirm Password</label>
      <input type="password" name="confirmPassword" />

      <label>Role</label>
      <select name="role">
        <option value="">Select a role</option>
        <option value="admin">Admin</option>
        <option value="standard">Standard User</option>
      </select>

      <button type="submit">Register</button>
    </>
  )
}

export default Register
