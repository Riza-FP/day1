function contact() {
    window.location.href = "contact.html";
}

const form = document.getElementById('contact-form');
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

    console.log({
        name,
        startDate,
        endDate,
        description,
        technologies,
        imageFileName: imageFile ? imageFile.name : null
    });

});