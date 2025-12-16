import express from 'express';
import { engine } from 'express-handlebars';
import dbPool from './src/connection/postgre.js';
import bcrypt from 'bcrypt';
import session from 'express-session';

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



app.use(express.urlencoded({ extended: false }));

// Global middleware to pass session data to all views
app.use((req, res, next) => {
  res.locals.isLogin = req.session.isLogin;
  res.locals.user = req.session.user;
  next();
});

app.get('/', home);
app.get('/my-project', renderMyProjectPage);
app.post('/my-project', addProject);
app.get('/register', registerForm);
app.post('/register', registerUser);

app.get('/login', loginForm);
app.post('/login', loginUser);
app.post('/logout', logout);

app.get('/project/:id', renderProjectDetail);

app.use('/assets', express.static('src/assets'));

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

function home(req, res) {
  res.render('index');
}

function registerForm(req, res) {
  res.render('register');
}

async function registerUser(req, res) {
  try {
    const { username, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const query = `INSERT INTO "userdata" (username, email, password) VALUES ($1, $2, $3)`;
    await dbPool.query(query, [username, email, hashedPassword]);

    // req.flash('success', 'Registration successful! Please login.');
    res.redirect('/login');
  } catch (err) {
    console.error(err);
    // req.flash('error', 'Registration failed. Please try again.');
    res.redirect('/register');
  }
}

function loginForm(req, res) {
  res.render('login');
}

async function loginUser(req, res) {
  try {
    const { email, password } = req.body;
    const query = `SELECT * FROM "userdata" WHERE email = $1`;
    const result = await dbPool.query(query, [email]);

    // Check if email exists
    if (result.rows.length === 0) {
      // req.flash('error', 'Email or Password incorrect');
      return res.redirect('/login');
    }

    const user = result.rows[0];
    const isPasswordValid = await bcrypt.compare(password, user.password);

    // Check password
    if (!isPasswordValid) {
      // req.flash('error', 'Email or Password incorrect');
      return res.redirect('/login');
    }

    // Set session
    req.session.isLogin = true;
    req.session.user = {
      id: user.id,
      username: user.username,
      email: user.email
    };

    // req.flash('success', `Welcome back, ${user.username}!`);
    res.redirect('/');
  } catch (err) {
    console.error(err);
    // req.flash('error', 'Login failed. Please try again.');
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