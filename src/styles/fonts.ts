import { Fraunces, Rubik } from "next/font/google";

// Rubik covers both Hebrew and Latin letters.
export const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["hebrew", "latin"],
});

// The "Umama" wordmark. Always written in English, in italic.
export const fraunces = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  style: ["italic"],
  weight: ["500"],
});
