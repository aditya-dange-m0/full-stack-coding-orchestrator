import React from 'react';

const TaskItem = ({ task, onComplete, onDelete }) => {
  return (
    <div className="p-4 bg-white shadow rounded flex justify-between items-center">
      <div>
        <h3 className="text-lg font-bold text-gray-900">{task.title}</h3>
        <p className="text-gray-700">{task.description}</p>
      </div>
      <div className="flex space-x-2">
        <button onClick={() => onComplete(task.id)} className="text-green-600 hover:text-green-800">Complete</button>
        <button onClick={() => onDelete(task.id)} className="text-red-600 hover:text-red-800">Delete</button>
      </div>
    </div>
  );
};

export default TaskItem;