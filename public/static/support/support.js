(function () {
  function configureChat() {
    var api = window.tidioChatApi;
    api.setColorPalette('#ac2858');

    // Local widget styling: does not change the shared Tidio project settings.
    if (typeof api.adjustStyles === 'function') {
      api.adjustStyles(
        '#tidio-chat-root {' +
          '--custom-action-color: #ac2858 !important;' +
          '--custom-action-color-contrast: #fff !important;' +
          '--focus-indicator-color: #ac2858 !important;' +
        '}'
      );
      var symbol = new URL('/static/brand/hotpatch-symbol-vibrant.svg', window.location.href).href;
      api.adjustStyles(
        '[data-testid="operator"].header-ava {' +
          'background-image: url("' + symbol + '") !important;' +
          'background-color: #fff !important;' +
          'background-size: contain !important;' +
          'background-position: center !important;' +
          'background-repeat: no-repeat !important;' +
        '}'
      );
    }

    var button = document.getElementById('open-chat');
    button.hidden = false;
    button.onclick = function () { api.open(); };
  }

  if (window.tidioChatApi) {
    window.tidioChatApi.on('ready', configureChat);
  } else {
    document.addEventListener('tidioChat-ready', configureChat);
  }
})();
