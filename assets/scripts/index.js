function contact() {
    window.location.href = "contact.html";
}

function home() {
    window.location.href = "index.html";
}

// Ensure projects render on page load
document.addEventListener('DOMContentLoaded', function () {
    displayProjects();
});

function project() {
    window.location.href = "my-project.html";
}

const form = document.getElementById('contact-form');
if (form) {
    form.addEventListener('submit', submitData);
}

const projectsContainer = document.getElementById('projects-container');

function displayProjects() {
    if (!projectsContainer) return;
    // projectsContainer.innerHTML = '';
    const projects = JSON.parse(localStorage.getItem('projects')) || [];

    // projects.forEach((project, index) => {
    //     const projectBox = document.createElement('div');
    //     projectBox.classList.add('project-box');

    const projectHTMLList = projects.map((project, index) => {
        return `
        <div class="project-box">
            <h3>${project.name}</h3>
            <p><strong>Duration:</strong> ${project.startDate} to ${project.endDate}</p>
            <p>${project.description}</p>
            <p><strong>Technologies:</strong> 
            <ul>${project.technologies.map(tech => `<li>${tech}</li>`).join('')}</ul></p>
            ${project.imageData ? `<img src="${project.imageData}" alt="${project.name} image">` : ''}
          <div style="margin-top:10px; display:flex; gap:8px;">
            <a href="edit-project.html?id=${index}" class="btn btn-secondary">Edit</a>
            <button type="button" class="btn btn-outline-danger" onclick="deleteProject(${index})">Delete</button>
            <a href="project-detail.html?id=${index}" class="btn btn-dark">Detail</a>
          </div>

        </div>
        `;
    });

    const allProjectsHTML = projectHTMLList.join('');

    projectsContainer.innerHTML = allProjectsHTML;
}


function saveProject(projectData) {
  let projects = JSON.parse(localStorage.getItem('projects')) || [];
  projects.push(projectData);
  localStorage.setItem('projects', JSON.stringify(projects));
  displayProjects();
}

function submitData(event) {
    event.preventDefault()

    const name = document.getElementById('name').value;
    const startDate = document.getElementById('startDate').value;
    const endDate = document.getElementById('endDate').value;
    const description = document.getElementById('message').value;

    const techElements = document.querySelectorAll('input[name="tech"]:checked');
    const technologies = Array.from(techElements).map(el => el.value);

    const imageInput = document.getElementById('image');
    const imageFile = imageInput.files[0];

    if (imageFile) {
        resizeImage(imageFile, 800, 600, function(resizedImageData) {
            saveProject({ name, startDate, endDate, description, technologies, imageData: resizedImageData });
            document.getElementById('contact-form').reset();
        });
    } else {
        saveProject({ name, startDate, endDate, description, technologies, imageData: null });
        document.getElementById('contact-form').reset();
    }

    console.log({
        name,
        startDate,
        endDate,
        description,
        technologies,
        imageFileName: imageFile ? imageFile.name : null
    });
}

function resizeImage(file, maxWidth, maxHeight, callback) {
    const reader = new FileReader();
    reader.onload = function (e) {
        const img = new Image();
        img.onload = function () {
            const canvas = document.createElement('canvas');
            let width = img.width;
            let height = img.height;


            if (width > height) {
                if (width > maxWidth) {
                    height = Math.round((height * maxWidth) / width);
                    width = maxWidth;
                }
            } else {
                if (height > maxHeight) {
                    width = Math.round((width * maxHeight) / height);
                    height = maxHeight;
                }
            }

            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            ctx.drawImage(img, 0, 0, width, height);


            const resizedImageData = canvas.toDataURL('image/jpeg', 0.8);
            callback(resizedImageData);
        };
        img.src = e.target.result;
    };
    reader.readAsDataURL(file);
}

function getProjectDetail() {
    const urlParams = new URLSearchParams(window.location.search);
    const projectId = urlParams.get('id');

    const detailDiv = document.getElementById('project-detail');

    if (projectId === null) {
        detailDiv.innerHTML = '<p>Project not found</p>';
        return;
    }

    const projects = JSON.parse(localStorage.getItem('projects')) || [];
    const project = projects[projectId];

    if (!project) {
        detailDiv.innerHTML = '<p>Project not found</p>';
        return;
    }

    detailDiv.innerHTML = `
        <h1>${project.name}</h1>
        ${project.imageData ? `<img src="${project.imageData}" alt="${project.name} image" style="max-width: 600px;">` : ''}
        
        <h3>Project Details</h3>
        <p><strong>Start Date:</strong> ${project.startDate}</p>
        <p><strong>End Date:</strong> ${project.endDate}</p>
        
        <h3>Description</h3>
        <p>${project.description}</p>
        
        <h3>Technologies Used</h3>
        <ul>
            ${project.technologies.map(tech => `<li>${tech}</li>`).join('')}
        </ul>
    `;
}


function deleteProject(index) {
    const projects = JSON.parse(localStorage.getItem('projects')) || [];
    if (index < 0 || index >= projects.length) return;

    if (!confirm('Are you sure you want to delete this project?')) return;

    const newProjects = projects.filter((_, i) => i !== index);
    localStorage.setItem('projects', JSON.stringify(newProjects));
    displayProjects();
}


function loadEditPage() {
  const urlParams = new URLSearchParams(window.location.search);
  const id = parseInt(urlParams.get('id'), 10);
  
  if (Number.isNaN(id)) {
    alert('Invalid project ID');
    window.location.href = 'my-project.html';
    return;
  }

  const projects = JSON.parse(localStorage.getItem('projects')) || [];
  const project = projects[id];
  
  if (!project) {
    alert('Project not found');
    window.location.href = 'my-project.html';
    return;
  }


  const nameEl = document.getElementById('name');
  const startEl = document.getElementById('startDate');
  const endEl = document.getElementById('endDate');
  const msgEl = document.getElementById('message');

  if (nameEl) nameEl.value = project.name || '';
  if (startEl) startEl.value = project.startDate || '';
  if (endEl) endEl.value = project.endDate || '';
  if (msgEl) msgEl.value = project.description || '';


  if (Array.isArray(project.technologies)) {
    project.technologies.forEach(t => {
      const checkbox = document.querySelector(`input[name="tech"][value="${t}"]`);
      if (checkbox) checkbox.checked = true;
    });
  }


  const form = document.getElementById('edit-form');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      const name = document.getElementById('name').value;
      const startDate = document.getElementById('startDate').value;
      const endDate = document.getElementById('endDate').value;
      const description = document.getElementById('message').value;
      const techElements = document.querySelectorAll('input[name="tech"]:checked');
      const technologies = Array.from(techElements).map(el => el.value);

      const imageInput = document.getElementById('image');
      const imageFile = imageInput.files[0];

      function updateProject(imageData) {
        const projects = JSON.parse(localStorage.getItem('projects')) || [];
        projects[id] = {
          ...projects[id],
          name,
          startDate,
          endDate,
          description,
          technologies,
          imageData: imageData !== undefined ? imageData : projects[id].imageData
        };
        localStorage.setItem('projects', JSON.stringify(projects));
        window.location.href = 'my-project.html';
      }

      if (imageFile) {
        resizeImage(imageFile, 800, 600, function (resized) {
          updateProject(resized);
        });
      } else {
        updateProject(undefined);
      }
    });
  }
}