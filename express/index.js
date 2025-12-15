import express from 'express';
import { engine } from 'express-handlebars';
import dbPool from './src/connection/postgre.js';

const app = express();
const port = process.env.PORT || 3000;


app.engine('handlebars', engine({
  defaultLayout: 'main',
  layoutsDir: 'src/views/layouts',
  partialsDir: 'src/views/partials'
}));
app.set('view engine', 'handlebars');
app.set('views', 'src/views');

app.use(express.urlencoded({ extended: false }));




app.get('/', (req, res) => {
  res.render('index');
});

app.get('/my-project', async (req, res) => {
  try {
    const query = 'SELECT * FROM "my-projects"';
    const result = await dbPool.query(query);
    const projects = result.rows;
    res.render('my-project', { projects });
  } catch (err) {
    console.error(err);
    res.send("Error fetching projects");
  }
});

app.post('/my-project', async (req, res) => {
  try {
    const { name, startDate, endDate, description, technologies } = req.body;
    let techArray = technologies;
    if (!Array.isArray(technologies)) {
      techArray = technologies ? [technologies] : [];
    }


    const image = '/assets/img/img2.jpg';

    const query = `INSERT INTO "my-projects" (name, start_date, end_date, description, technologies, image) 
                   VALUES ($1, $2, $3, $4, $5, $6)`;
    const values = [name, startDate, endDate, description, techArray, image];

    await dbPool.query(query, values);
    res.redirect('/my-project');
  } catch (err) {
    console.error(err);
    res.send("Error adding project");
  }
});

app.get('/project/:id', async (req, res) => {
  try {
    const id = req.params.id;
    const query = 'SELECT * FROM "my-projects" WHERE id = $1';
    const result = await dbPool.query(query, [id]);

    if (result.rows.length > 0) {
      const project = result.rows[0];
      res.render('project-detail', { project });
    } else {
      res.render('project-detail', { project: null });
    }
  } catch (err) {
    console.error(err);
    res.send("Error fetching project detail");
  }
});

app.use('/assets', express.static('src/assets'));

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});
