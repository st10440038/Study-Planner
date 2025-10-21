document.addEventListener('DOMContentLoaded', ()=>{
  // Activate saved dark mode across pages
  if(localStorage.getItem('darkMode')==='true'){
    document.body.classList.add('dark-mode');
  }

  // Toggle buttons
  document.querySelectorAll('.dark-toggle').forEach(toggle=>{
    toggle.addEventListener('click', ()=>{
      document.body.classList.toggle('dark-mode');
      localStorage.setItem('darkMode', document.body.classList.contains('dark-mode'));
    });
  });
});
