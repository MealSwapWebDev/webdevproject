import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { Label } from "../ui/label.jsx";

const AuthForm = ({ user, isLogin, onChildChange, onSubmit }) => {
  return (
    <form onSubmit={onSubmit} autoComplete="off" className="grid gap-4">
      {!isLogin ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="form-group grid gap-2">
            <Label htmlFor="first-name-input">First Name</Label>
            <Input
              type="text"
              className="form-control"
              id="first-name-input"
              value={user.firstName}
              onChange={onChildChange}
              name="firstName"
              placeholder="first name"
              required
            />
          </div>
          <div className="form-group grid gap-2">
            <Label htmlFor="last-name-input">Last Name</Label>
            <Input
              type="text"
              className="form-control"
              id="last-name-input"
              value={user.lastName}
              onChange={onChildChange}
              name="lastName"
              placeholder="last name"
              required
            />
          </div>
        </div>
      ) : (
        <></>
      )}
      <div className="form-group grid gap-2">
        <Label htmlFor="email-input">Email</Label>
        <Input
          type="email"
          className="form-control"
          id="email-input"
          value={user.email}
          onChange={onChildChange}
          name="email"
          placeholder="email"
          required
        />
      </div>
      <div className="form-group grid gap-2">
        <Label htmlFor="password-input">Password</Label>
        <Input
          type="password"
          className="form-control"
          id="password-input"
          value={user.password}
          onChange={onChildChange}
          name="password"
          min="0"
          placeholder="password"
          required
        />
      </div>
      <div className="form-group">
        <Button type="submit" className="btn btn-primary w-full" onSubmit={onSubmit}>
          Submit
        </Button>
      </div>
    </form>
  );
};

export default AuthForm;
