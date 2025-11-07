'use client';

import { useState, useEffect } from 'react';

interface Transaction {
  id: number;
  description: string;
  amount: number;
  type: string;
}

interface Balance {
  income: number;
  expenses: number;
  balance: number;
}

export default function Home() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [balance, setBalance] = useState<Balance>({ income: 0, expenses: 0, balance: 0 });
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [type, setType] = useState('expense');
  const [loading, setLoading] = useState(false);

  // Fetch transactions from backend
  const fetchTransactions = async () => {
    try {
      const response = await fetch('http://localhost:8000/transactions');
      const data = await response.json();
      setTransactions(data);
    } catch (error) {
      console.error('Error fetching transactions:', error);
    }
  };

  // Fetch balance from backend
  const fetchBalance = async () => {
    try {
      const response = await fetch('http://localhost:8000/balance');
      const data = await response.json();
      setBalance(data);
    } catch (error) {
      console.error('Error fetching balance:', error);
    }
  };

  // Load data when page loads
  useEffect(() => {
    fetchTransactions();
    fetchBalance();
  }, []);

  // Add a new transaction
  const addTransaction = async () => {
    if (!description.trim() || !amount || parseFloat(amount) <= 0) return;
    
    setLoading(true);
    try {
      const response = await fetch('http://localhost:8000/transactions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: description,
          amount: parseFloat(amount),
          type: type,
        }),
      });
      const newTransaction = await response.json();
      setTransactions([...transactions, newTransaction]);
      setDescription('');
      setAmount('');
      fetchBalance();
    } catch (error) {
      console.error('Error adding transaction:', error);
    }
    setLoading(false);
  };

  // Delete a transaction
  const deleteTransaction = async (id: number) => {
    try {
      await fetch(`http://localhost:8000/transactions/${id}`, {
        method: 'DELETE',
      });
      setTransactions(transactions.filter(t => t.id !== id));
      fetchBalance();
    } catch (error) {
      console.error('Error deleting transaction:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-blue-100 p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-center text-green-900 mb-8">
           Budget Tracker
        </h1>

        {/* Balance Summary */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-white rounded-lg shadow-lg p-6">
            <p className="text-gray-600 text-sm mb-1">Total Income</p>
            <p className="text-2xl font-bold text-green-600">
              ₹{balance.income.toFixed(2)}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <p className="text-gray-600 text-sm mb-1">Total Expenses</p>
            <p className="text-2xl font-bold text-red-600">
              ₹{balance.expenses.toFixed(2)}
            </p>
          </div>
          <div className="bg-white rounded-lg shadow-lg p-6">
            <p className="text-gray-600 text-sm mb-1">Balance</p>
            <p className={`text-2xl font-bold ${balance.balance >= 0 ? 'text-blue-900' : 'text-red-600'}`}>
              ₹{balance.balance.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Add Transaction Section */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Add Transaction</h2>
          
          <div className="space-y-4">
            <div>
              <label className="block text-base font-medium text-gray-900 mb-1">
                Description
              </label>
              <input
                type="text"
                className="w-full p-3 border border-gray-00 rounded-lg focus:outline-none text-gray-400 focus:ring-2 focus:ring-green-500"
                placeholder="e.g., Salary, Groceries, Rent..."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-base font-medium text-gray-700 mb-1">
                Amount (₹)
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                className="w-full p-3 border text-gray-400 border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Type
              </label>
              <div className="flex gap-4">
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="income"
                    checked={type === 'income'}
                    onChange={(e) => setType(e.target.value)}
                    className="mr-2"
                  />
                  <span className="text-green-600 font-medium">Income</span>
                </label>
                <label className="flex items-center">
                  <input
                    type="radio"
                    value="expense"
                    checked={type === 'expense'}
                    onChange={(e) => setType(e.target.value)}
                    className="mr-2"
                  />
                  <span className="text-red-600 font-medium">Expense</span>
                </label>
              </div>
            </div>

            <button
              onClick={addTransaction}
              disabled={loading || !description.trim() || !amount || parseFloat(amount) <= 0}
              className="w-full bg-green-600 text-white py-3 px-4 rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
            >
              {loading ? 'Adding...' : 'Add Transaction'}
            </button>
          </div>
        </div>

        {/* Transactions List */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <h2 className="text-xl font-semibold mb-4 text-gray-700">Transactions</h2>
          
          {transactions.length === 0 ? (
            <div className="text-center text-gray-500 py-8">
              <p className="text-lg">No transactions yet!</p>
              <p className="text-sm mt-2">Add your first transaction above 👆</p>
            </div>
          ) : (
            <div className="space-y-2">
              {transactions.map((transaction) => (
                <div
                  key={transaction.id}
                  className="flex justify-between items-center p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex-1">
                    <p className="font-medium text-gray-800">{transaction.description}</p>
                    <p className="text-sm text-gray-500">
                      {transaction.type === 'income' ? '💵 Income' : '💸 Expense'}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <p className={`text-xl font-bold ${transaction.type === 'income' ? 'text-green-600' : 'text-red-600'}`}>
                      {transaction.type === 'income' ? '+' : '-'}₹{transaction.amount.toFixed(2)}
                    </p>
                    <button
                      onClick={() => deleteTransaction(transaction.id)}
                      className="text-red-500 hover:text-red-700 font-bold text-2xl"
                      title="Delete transaction"
                    >
                      ×
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
