import { combineReducers, configureStore } from "@reduxjs/toolkit";
import userReducer, { removeUser } from "./userSlice";
import feedReducer from "./feedSlice";
import connectionReducer from "./connectionSlice";
import requestReducer from "./requestSlice";
import skillsReducer from "./skillsSlice";
import notificationReducer from "./notificationSlice";
import onlineReducer from "./onlineSlice";

const appReducer = combineReducers({
    user: userReducer,
    feed: feedReducer,
    connection: connectionReducer,
    request: requestReducer,
    skills: skillsReducer,
    notifications: notificationReducer,
    online: onlineReducer,
  });

// Signing out clears everything that belonged to that account (skills are public).
const rootReducer = (state, action) =>
  appReducer(
    action.type === removeUser.type ? { skills: state?.skills } : state,
    action,
  );

export default configureStore({ reducer: rootReducer });
