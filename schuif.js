for (const i of document.querySelectorAll('.schuif input')) { const z = () => i.parentNode.style.setProperty('--x', i.value + '%'); i.addEventListener('input', z); z(); }
