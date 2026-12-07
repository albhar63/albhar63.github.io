    function switchLanguage() {
      const url = window.location.href;
      if (url.includes('/en/')) {
        window.location.href = url.replace('/en/', '/ar/');
      }
    }
  
