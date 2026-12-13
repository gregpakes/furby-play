// Keep the controller on one secure origin for Web Bluetooth and saved permissions.
export default {
  fetch(request, env) {
    const url = new URL(request.url);
    if (url.hostname === 'furby-play.com' && url.protocol === 'http:') {
      url.protocol = 'https:';
      return Response.redirect(url.href, 308);
    }
    return env.ASSETS.fetch(request);
  }
};
