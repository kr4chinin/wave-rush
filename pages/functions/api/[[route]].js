// Pages keeps the game and its score service on the same public origin.
export function onRequest({request,env}){
  return env.SURF.fetch(request);
}
