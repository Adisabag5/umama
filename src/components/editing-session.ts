import { createContext, useContext } from "react";

// One open form, from the moment it shows until it is removed. A new form for
// the same record is another session. A save refreshes every form, but only the
// session that sent it may say how it went.
type EditingSession = {
  // A save sent from here worked. Called before anything is read again.
  saved: () => void;
};

// Filled by EditorFrame. Without one, such as in a list, there is no form to hold.
const nowhere: EditingSession = { saved: () => {} };

export const EditingSessionContext = createContext(nowhere);

export const useEditingSession = () => useContext(EditingSessionContext);
