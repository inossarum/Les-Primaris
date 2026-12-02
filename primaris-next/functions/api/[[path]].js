import {createHttpHandler} from "../../server/http-auth.mjs";
export const onRequest=({request,env})=>createHttpHandler({enabled:env.PRIMARIS_API_ENABLED==="true",db:env.PRIMARIS_DB,issuer:env.PRIMARIS_ACCESS_ISSUER,audience:env.PRIMARIS_ACCESS_AUD,origin:"https://les-primaris-preview.pages.dev"})(request);
