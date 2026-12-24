export const THEME_KEY = "ttt-theme";
// Runs before the first paint (see layout.tsx): the saved choice, else what the system asks for
export const THEME_SCRIPT = `try{var t=localStorage.getItem("${THEME_KEY}")}catch(e){}document.documentElement.dataset.theme=t==="day"||t==="night"?t:matchMedia("(prefers-color-scheme: dark)").matches?"night":"day"`;
