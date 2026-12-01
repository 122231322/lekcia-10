const express = require('express');

const app = express();
const port = process.env.PORT || 3002;

app.use(express.json());

// Request logger middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.originalUrl}`);
  next();
});

function isValidPayload(body) {
  return Boolean(body) && typeof body === 'object' && !Array.isArray(body) && Object.keys(body).length > 0;
}

function parseId(rawId) {
  const id = Number(rawId);
  return Number.isInteger(id) && id > 0 ? id : null;
}

function registerSingletonRoutes(basePath, initialData, resourceName) {
  let data = { ...initialData };
  const hasId = initialData.id !== undefined;

  app.get(basePath, (req, res) => {
    if (!data) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }
    res.status(200).json(data);
  });

  app.post(basePath, (req, res) => {
    if (!isValidPayload(req.body)) {
      return res.status(400).json({ error: 'Request body must be a non-empty JSON object' });
    }
    data = hasId ? { ...req.body, id: data?.id ?? initialData.id } : { ...req.body };
    res.status(201).json(data);
  });

  app.put(basePath, (req, res) => {
    if (!data) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }
    if (!isValidPayload(req.body)) {
      return res.status(400).json({ error: 'Request body must be a non-empty JSON object' });
    }
    data = hasId ? { ...req.body, id: data.id } : { ...req.body };
    res.status(200).json(data);
  });

  app.patch(basePath, (req, res) => {
    if (!data) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }
    if (!isValidPayload(req.body)) {
      return res.status(400).json({ error: 'Request body must be a non-empty JSON object' });
    }
    data = hasId ? { ...data, ...req.body, id: data.id } : { ...data, ...req.body };
    res.status(200).json(data);
  });

  app.delete(basePath, (req, res) => {
    if (!data) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }
    const deleted = data;
    data = null;
    res.status(200).json({ message: `${resourceName} deleted successfully`, data: deleted });
  });
}

function registerCollectionRoutes(basePath, initialItems, resourceName) {
  const items = initialItems.map((item) => ({ ...item }));

  app.get(basePath, (req, res) => {
    res.status(200).json(items);
  });

  app.get(`${basePath}/:id`, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid ID' });
    }
    const item = items.find((entry) => entry.id === id);
    if (!item) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }
    res.status(200).json(item);
  });

  app.post(basePath, (req, res) => {
    if (!isValidPayload(req.body)) {
      return res.status(400).json({ error: 'Request body must be a non-empty JSON object' });
    }
    const nextId = items.length > 0 ? Math.max(...items.map((entry) => entry.id)) + 1 : 1;
    const newItem = { ...req.body, id: nextId };
    items.push(newItem);
    res.status(201).json(newItem);
  });

  app.put(`${basePath}/:id`, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid ID' });
    }
    const index = items.findIndex((entry) => entry.id === id);
    if (index === -1) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }
    if (!isValidPayload(req.body)) {
      return res.status(400).json({ error: 'Request body must be a non-empty JSON object' });
    }
    items[index] = { ...req.body, id };
    res.status(200).json(items[index]);
  });

  app.patch(`${basePath}/:id`, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid ID' });
    }
    const index = items.findIndex((entry) => entry.id === id);
    if (index === -1) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }
    if (!isValidPayload(req.body)) {
      return res.status(400).json({ error: 'Request body must be a non-empty JSON object' });
    }
    items[index] = { ...items[index], ...req.body, id };
    res.status(200).json(items[index]);
  });

  app.delete(`${basePath}/:id`, (req, res) => {
    const id = parseId(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'Invalid ID' });
    }
    const index = items.findIndex((entry) => entry.id === id);
    if (index === -1) {
      return res.status(404).json({ error: `${resourceName} not found` });
    }
    const [deleted] = items.splice(index, 1);
    res.status(200).json({ message: `${resourceName} deleted successfully`, data: deleted });
  });
}

// 1. მომხმარებლის შესახებ ინფორმაცია (CRUD)
registerSingletonRoutes(
  '/user',
  {
    id: 1,
    name: 'Sofi Iremashvili',
    age: 15,
    position: ['Student', 'Backend Developer'],
    bio: 'Web development student learning Node.js and Express.js.'
  },
  'User'
);

// 2. პროექტების მასივი (CRUD)
registerCollectionRoutes(
  '/projects',
  [
    {
      id: 1,
      title: 'Personal Portfolio API',
      description: 'REST API built with Express.js to serve user, projects, and contact data.',
      technologies: ['Node.js', 'Express.js'],
      status: 'completed'
    },
    {
      id: 2,
      title: 'Task Manager App',
      description: 'Simple task tracking application with CRUD operations.',
      technologies: ['JavaScript', 'HTML', 'CSS'],
      status: 'in-progress'
    },
    {
      id: 3,
      title: 'Weather Dashboard',
      description: 'Web app that displays current weather forecasts by city.',
      technologies: ['JavaScript', 'REST API'],
      status: 'planned'
    }
  ],
  'Project'
);

// 3. საკონტაქტო ინფორმაცია (CRUD)
registerSingletonRoutes(
  '/contact',
  {
    email: 'sofi.iremashvili@example.com',
    phone: '+995 555 00 00 00',
    location: 'Tbilisi, Georgia',
    github: 'https://github.com/sofi-iremashvili'
  },
  'Contact'
);

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Server is running on http://localhost:${port}`);
  });
}

module.exports = app;
