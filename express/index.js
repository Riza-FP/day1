import express from 'express';
import { engine } from 'express-handlebars';

const app = express();
const port = process.env.PORT || 3000;


app.engine('handlebars', engine({
  defaultLayout: 'main',
  layoutsDir: 'src/views/layouts',
  partialsDir: 'src/views/partials'
}));
app.set('view engine', 'handlebars');
app.set('views', 'src/views');

const projects = [
  {
    name: "Mobile App",
    startDate: "2021-01-01",
    endDate: "2021-03-01",
    description: "App that used for dumbways student, it was deployed 3 months ago with React Native",
    technologies: ["React Native", "Node JS"],
    imageData: "/assets/img/img2.jpg"
  },
  {
    name: "Web App",
    startDate: "2022-01-01",
    endDate: "2022-03-01",
    description: "Web application for dumbways student, it was deployed 3 months ago with React JS",
    technologies: ["React JS", "Node JS"],
    imageData: "/assets/img/img3.png"
  }
];


app.get('/', (req, res) => {
  res.render('index');
});

app.get('/my-project', (req, res) => {
  res.render('my-project', { projects });
});

app.get('/project/:id', (req, res) => {
  const id = req.params.id;
  const project = projects[id];
  res.render('project-detail', { project });
});

app.use('/assets', express.static('src/assets'));

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
