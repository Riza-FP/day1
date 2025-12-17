import express from 'express';
import { engine } from 'express-handlebars';
import dbPool from './src/connection/postgre.js';
import bcrypt from 'bcrypt';
import session from 'express-session';
import multer from 'multer';
import path from 'path';
import flash from 'express-flash';

const app = express();
const port = process.env.PORT || 3000;


app.engine('handlebars', engine({
  defaultLayout: 'main',
  layoutsDir: 'src/views/layouts',
  partialsDir: 'src/views/partials'
}));
app.set('view engine', 'handlebars');
app.set('views', 'src/views');

app.use(session({
  cookie: {
    maxAge: 2 * 60 * 60 * 1000 // 2 hours
  },
  store: new session.MemoryStore(),
  saveUninitialized: true,
  resave: false,
  secret: 'secret'
}));

app.use(flash());


app.use(express.urlencoded({ extended: false }));

// Global middleware to pass session data to all views
app.use((req, res, next) => {
  res.locals.isLogin = req.session.isLogin;
  res.locals.user = req.session.user;
  next();
});

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, './src/assets/uploads');
  },
  filename: function (req, file, cb) {
    cb(null, file.fieldname + Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage: storage });

app.get('/', home);
app.get('/my-project', renderMyProjectPage);
app.post('/my-project', upload.single('image'), addProject);
app.get('/register', registerForm);
app.post('/register', registerUser);

app.get('/login', loginForm);
app.post('/login', loginUser);
app.post('/logout', logout);

app.get('/project/:id', renderProjectDetail);
app.post('/delete-project/:id', deleteProject);
app.get('/edit-project/:id', renderEditProject);
app.post('/edit-project/:id', upload.single('image'), updateProject);

app.use('/assets', express.static('src/assets'));

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

function home(req, res) {
  res.render('index');
}

function registerForm(req, res) {
  res.render('register', { message: req.flash('error') });
}

async function registerUser(req, res) {
  try {
    const { username, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const query = `INSERT INTO "userdata" (username, email, password) VALUES ($1, $2, $3)`;
    await dbPool.query(query, [username, email, hashedPassword]);

    res.redirect('/login');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Registration failed. Please try again.');
    res.redirect('/register');
  }
}

function loginForm(req, res) {
  res.render('login', {
    message: req.flash('error')
  });
}

async function loginUser(req, res) {
  try {
    const { email, password } = req.body;
    const query = `SELECT * FROM "userdata" WHERE email = $1`;
    const result = await dbPool.query(query, [email]);

    // Check if email exists
    if (result.rows.length === 0) {
      req.flash('error', 'Email or Password incorrect');
      return res.redirect('/login');
    }

    const user = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);

    // Check password
    if (!isPasswordValid) {
      req.flash('error', 'Email or Password incorrect');
      return res.redirect('/login');
    }

    // Set session
    req.session.isLogin = true;
    req.session.user = {
      id: user.id,
      username: user.username,
      email: user.email
    };

    res.redirect('/');
  } catch (err) {
    console.error(err);
    req.flash('error', 'Login failed. Please try again.');
    res.redirect('/login');
  }
}

function logout(req, res) {
  req.session.destroy();
  res.redirect('/login');
}

async function renderMyProjectPage(req, res) {
  try {
    const query = 'SELECT * FROM "my-projects"';
    const result = await dbPool.query(query);
    const projects = result.rows.map(project => ({
      ...project,
      start_date: project.start_date.toISOString().split('T')[0],
      end_date: project.end_date.toISOString().split('T')[0]
    }));
    res.render('my-project', { projects });
  } catch (err) {
    console.error(err);
    res.send("Error fetching projects");
  }
}

async function addProject(req, res) {
  try {
    const { name, startDate, endDate, description, technologies } = req.body;
    let techArray = technologies;
    if (!Array.isArray(technologies)) {
      techArray = technologies ? [technologies] : [];
    }


    const image = req.file ? '/assets/uploads/' + req.file.filename : null;

    const query = `INSERT INTO "my-projects" (name, start_date, end_date, description, technologies, image) 
                   VALUES ($1, $2, $3, $4, $5, $6)`;
    const values = [name, startDate, endDate, description, techArray, image];

    await dbPool.query(query, values);
    res.redirect('/my-project');
  } catch (err) {
    console.error(err);
    res.send("Error adding project");
  }
}

async function renderProjectDetail(req, res) {
  try {
    const id = req.params.id;
    const query = 'SELECT * FROM "my-projects" WHERE id = $1';
    const result = await dbPool.query(query, [id]);

    if (result.rows.length > 0) {
      const project = result.rows[0];
      project.start_date = project.start_date.toISOString().split('T')[0];
      project.end_date = project.end_date.toISOString().split('T')[0];
      res.render('project-detail', { project });
    } else {
      res.render('project-detail', { project: null });
    }
  } catch (err) {
    console.error(err);
    res.send("Error fetching project detail");
  }
}

async function deleteProject(req, res) {
  try {
    const id = req.params.id;
    const query = 'DELETE FROM "my-projects" WHERE id = $1';
    await dbPool.query(query, [id]);
    res.redirect('/my-project');
  } catch (err) {
    console.error(err);
    res.send("Error deleting project");
  }
}

async function renderEditProject(req, res) {
  try {
    const id = req.params.id;
    const query = 'SELECT * FROM "my-projects" WHERE id = $1';
    const result = await dbPool.query(query, [id]);

    if (result.rows.length === 0) {
      return res.send("Project not found");
    }

    const project = result.rows[0];

    // Format dates for input value (YYYY-MM-DD)
    project.start_date = project.start_date.toISOString().split('T')[0];
    project.end_date = project.end_date.toISOString().split('T')[0];

    // Create a helper object for checkboxes
    project.techs = {
      NodeJS: project.technologies.includes('Node JS'),
      ReactJS: project.technologies.includes('React JS'),
      NextJS: project.technologies.includes('Next JS'),
      TypeScript: project.technologies.includes('TypeScript'),
    };

    res.render('edit-project', { project });
  } catch (err) {
    console.error(err);
    res.send("Error fetching project for edit");
  }
}

async function updateProject(req, res) {
  try {
    const id = req.params.id;
    const { name, startDate, endDate, description, technologies } = req.body;
    let techArray = technologies;
    if (!Array.isArray(technologies)) {
      techArray = technologies ? [technologies] : [];
    }

    let imageUpdate = "";
    const values = [name, startDate, endDate, description, techArray, id];

    if (req.file) {
      const image = '/assets/uploads/' + req.file.filename;
      imageUpdate = `, image = $7`;
      values.push(image);
    }

    const query = `
      UPDATE "my-projects" 
      SET name = $1, start_date = $2, end_date = $3, description = $4, technologies = $5${imageUpdate}
      WHERE id = $6
    `;

    await dbPool.query(query, values);
    res.redirect('/my-project');
  } catch (err) {
    console.error(err);
    res.send("Error updating project");
  }
}