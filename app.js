const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000; 

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Use an environment variable for the MongoDB Atlas connection string when available.
// Set MONGODB_URI in your environment (preferred) or replace the placeholder below.
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://<username>:<password>@<cluster-name>.mongodb.net/employeeDB?retryWrites=true&w=majority';

// Connect to MongoDB with recommended options and clearer logging.
mongoose.connect(MONGODB_URI, { useNewUrlParser: true, useUnifiedTopology: true })
    .then(() => console.log('Connected to MongoDB Atlas'))
    .catch(err => console.error('Could not connect to MongoDB Atlas:', err.message || err));

mongoose.connection.on('disconnected', () => {
    console.warn('Mongoose disconnected from MongoDB');
});
mongoose.connection.on('error', err => {
    console.error('Mongoose connection error:', err.message || err);
});

const employeeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    position: {
        type: String,
        required: true,
        trim: true
    },
    salary: {
        type: Number,
        required: true,
        min: 0
    }
}, { timestamps: true });

const Employee = mongoose.model('Employee', employeeSchema);

// GET api: Retrieve all employee information
app.get('/api/employees', async (req, res) => {
    try {
        const employees = await Employee.find();
        res.status(200).json(employees);
    } catch (error) {
        res.status(500).json({ message: 'Error fetching employees', error: error.message });
    }
});

// GET api: Retrieve one single employee information
app.get('/api/employees/:id', async (req, res) => {
    try {
        const employee = await Employee.findById(req.params.id);
        if (!employee) {
            return res.status(404).json({ message: 'Employee not found' });
        }
        res.status(200).json(employee);
    } catch (error) {
        if (error.name === 'CastError') {
             return res.status(400).json({ message: 'Invalid Employee ID format' });
        }
        res.status(500).json({ message: 'Error fetching employee', error: error.message });
    }
});

// POST api: Add new employee to database
app.post('/api/employees', async (req, res) => {
    try {
        const newEmployee = new Employee(req.body);
        const savedEmployee = await newEmployee.save();
        res.status(201).json(savedEmployee);
    } catch (error) {
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'Validation Error', details: error.message });
        }
        res.status(400).json({ message: 'Error adding employee', error: error.message });
    }
});

// PUT api: Update information of the employee
app.put('/api/employees/:id', async (req, res) => {
    try {
        const updatedEmployee = await Employee.findByIdAndUpdate(
            req.params.id,
            req.body,
            { new: true, runValidators: true }
        );

        if (!updatedEmployee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        res.status(200).json(updatedEmployee);
    } catch (error) {
        if (error.name === 'CastError') {
             return res.status(400).json({ message: 'Invalid Employee ID format' });
        }
        if (error.name === 'ValidationError') {
            return res.status(400).json({ message: 'Validation Error', details: error.message });
        }
        res.status(500).json({ message: 'Error updating employee', error: error.message });
    }
});

// DELETE api: Delete a single employee from database
app.delete('/api/employees/:id', async (req, res) => {
    try {
        const deletedEmployee = await Employee.findByIdAndDelete(req.params.id);

        if (!deletedEmployee) {
            return res.status(404).json({ message: 'Employee not found' });
        }

        res.status(200).json({ message: 'Employee deleted successfully', employeeId: req.params.id });
    } catch (error) {
        if (error.name === 'CastError') {
             return res.status(400).json({ message: 'Invalid Employee ID format' });
        }
        res.status(500).json({ message: 'Error deleting employee', error: error.message });
    }
});

// Static File Serving for Frontend (dist/Frontend)
app.use(express.static(path.join(__dirname, 'dist', 'Frontend')));

// Catch-all route for frontend routing
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'dist', 'Frontend', 'index.html'));
});

// Start the server
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});