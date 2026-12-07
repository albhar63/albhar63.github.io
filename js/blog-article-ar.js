    function switchLanguage() {
      const url = window.location.href;
      if (url.includes('/ar/')) {
        window.location.href = url.replace('/ar/', '/en/');
      }
    }
  
