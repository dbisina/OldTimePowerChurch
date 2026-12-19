/** The Studio: routes for the admin subdomain. */
import { useEffect, type ComponentType } from "react";
import { Route, Switch, useLocation } from "wouter";
import Login from "./Login";
import Overview from "./Overview";
import Library from "./Library";
import SermonForm from "./SermonForm";
import Teachings from "./Teachings";
import TeachingEditor from "./TeachingEditor";
import Worship from "./Worship";
import Announcements from "./Announcements";
import Comments from "./Comments";
import Inbox from "./Inbox";
import Subscribers from "./Subscribers";
import Analytics from "./Analytics";
import Settings from "./Settings";

const SCREENS: [string, ComponentType][] = [
  ["/dashboard", Overview],
  ["/sermons", Library],
  ["/sermons/:id", SermonForm],
  ["/teachings", Teachings],
  ["/teachings/:id", TeachingEditor],
  ["/worship", Worship],
  ["/announcements", Announcements],
  ["/comments", Comments],
  ["/inbox", Inbox],
  ["/subscribers", Subscribers],
  ["/analytics", Analytics],
  ["/settings", Settings],
];

/** Sends anyone without a token to the sign-in page. The server checks every request as well. */
function Guard({ screen: Screen }: { screen: ComponentType }) {
  const [location, navigate] = useLocation();
  const signedIn = !!localStorage.getItem("adminToken");
  useEffect(() => {
    if (!signedIn) navigate("/login", { replace: true });
  }, [signedIn, navigate]);
  // Keyed so that moving from one item to another starts a fresh form.
  return signedIn ? <Screen key={location} /> : null;
}

export default function Studio() {
  return (
    <Switch>
      {SCREENS.map(([path, screen]) => (
        <Route key={path} path={path}>
          <Guard screen={screen} />
        </Route>
      ))}
      <Route component={Login} />
    </Switch>
  );
}
