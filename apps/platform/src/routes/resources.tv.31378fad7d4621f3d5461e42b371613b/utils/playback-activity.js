// Served as a classic script for Tizen's Chrome 76 engine.
(() => {
  let activityPort;
  let playing = false;
  const loopback = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

  function report(active) {
    playing = active;
    if (activityPort)
      activityPort.postMessage(
        playing ? 'zoff:tv:playing' : 'zoff:tv:inactive',
      );
  }

  window.addEventListener('message', (event) => {
    // Tizen's packaged file: parent can have an opaque origin. Only reply
    // through the supplied port, never to a wildcard window target.
    if (
      event.origin !== window.location.origin &&
      event.origin !== 'null' &&
      event.origin !== 'file://' &&
      !(loopback.test(window.location.origin) && loopback.test(event.origin))
    )
      return;
    if (
      window.parent === window ||
      event.source !== window.parent ||
      event.data !== 'zoff:tv:activity' ||
      event.ports.length !== 1
    )
      return;
    if (activityPort) activityPort.close();
    activityPort = event.ports[0];
    report(playing);
  });

  window.onYouTubeIframeAPIReady = () => {
    new window.YT.Player('player', {
      events: {
        onReady: ({ target }) => report(target.getPlayerState() === 1),
        onStateChange: ({ data }) => report(data === 1),
        onError: () => report(false),
      },
    });
  };
})();
