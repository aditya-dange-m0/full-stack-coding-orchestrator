import React, { useState, useEffect } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import TaskList from '../components/TaskList';
import AddTaskForm from '../components/AddTaskForm';

const Home = () => {
  const [tasks, setTasks] = useState([]);
  const [showAddTaskForm, setShowAddTaskForm] = useState(false);

  useEffect(() => {
    fetchTasks();
  }, []);

  const fetchTasks = async () => {
    try {
      const response = await fetch('http://localhost:8000/api/tasks');
      const data = await response.json();
      setTasks(data);
    } catch (error) {
      console.error('Error fetching tasks:', error);
    }
  };

  const addTask = async (task) => {
    try {
      const response = await fetch('http://localhost:8000/api/tasks', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(task),
      });
      if (response.ok) {
        fetchTasks();
        setShowAddTaskForm(false);
      }
    } catch (error) {
      console.error('Error adding task:', error);
    }
  };

  const completeTask = async (id) => {
    try {
      await fetch(`http://localhost:8000/api/tasks/${id}`, {
        method: 'PUT',
      });
      fetchTasks();
    } catch (error) {
      console.error('Error completing task:', error);
    }
  };

  const deleteTask = async (id) => {
    try {
      await fetch(`http://localhost:8000/api/tasks/${id}`, {
        method: 'DELETE',
      });
      fetchTasks();
    } catch (error) {
      console.error('Error deleting task:', error);
    }
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header onAddTaskClick={() => setShowAddTaskForm(true)} />
      <main className="flex-grow container mx-auto p-4">
        {showAddTaskForm && <AddTaskForm onAdd={addTask} />}
        <TaskList tasks={tasks} onComplete={completeTask} onDelete={deleteTask} />
      </main>
      <Footer />
    </div>
  );
};

export default Home;