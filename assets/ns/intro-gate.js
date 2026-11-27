// Pure decision for the home intro (kept free of three/GSAP so it can be unit-tested in node).
/** The 7s intro plays once per session, only with WebGL and without reduced motion. */
export const shouldPlayIntro = ({ reduced, webgl, seen }) => !reduced && !!webgl && !seen;
