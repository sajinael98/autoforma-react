import pkg from "../../package.json";
export const version = pkg.version;
export const repository = "https://github.com/sajinael98/autoforma-react";
export const installCommand = `npm install autoforma-react@${version} react-hook-form`;
export const asset = (name: string) => import.meta.env.BASE_URL + name;
