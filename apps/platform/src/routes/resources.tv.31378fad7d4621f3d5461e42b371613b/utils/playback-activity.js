// Served as a classic script for Tizen's Chrome 76 engine.
(() => {
  let recipient;
  let playing = false;

  function report(active) {
    playing = active;
    if (!recipient) return;
    // A packaged file: app has an opaque origin. Send only the state,
    // never video IDs, room names or positions.
    window.parent.postMessage(
      playing ? 'zoff:tv:playing' : 'zoff:tv:inactive',
      recipient,
    );
  }

  window.addEventListener('message', ({ source, origin, data }) => {
    if (source !== window.parent || data !== 'zoff:tv:activity') return;
    const packaged = origin === 'null' || origin === 'file://';
    if (
      !packaged &&
      origin !== window.location.origin &&
      !/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    )
      return;
    recipient = packaged ? '*' : origin;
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
