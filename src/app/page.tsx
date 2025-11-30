'use client';

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Loader2, AlertCircle, CheckCircle, Clock, Target, Zap, TrendingUp, Calendar } from 'lucide-react';

interface TaskInput {
  id: string;
  title: string;
  dueDate: string;
  estimatedHours: number;
  importance: number;
  dependencies: string[];
}

interface ScoredTask extends TaskInput {
  priorityScore: number;
  scoreBreakdown: {
    urgencyScore: number;
    importanceScore: number;
    effortScore: number;
    dependencyScore: number;
    totalScore: number;
  };
  explanation: string;
}

interface AnalysisResult {
  scoredTasks: ScoredTask[];
  circularDependencies: string[];
}

interface SuggestionResult {
  recommendations: ScoredTask[];
  reasoning: string;
}

type SortingStrategy = 'smart_balance' | 'fastest_wins' | 'high_impact' | 'deadline_driven';

export default function SmartTaskAnalyzer() {
  const [tasks, setTasks] = useState<TaskInput[]>([]);
  const [currentTask, setCurrentTask] = useState<Partial<TaskInput>>({
    title: '',
    dueDate: '',
    estimatedHours: 1,
    importance: 5,
    dependencies: []
  });
  const [jsonInput, setJsonInput] = useState('');
  const [strategy, setStrategy] = useState<SortingStrategy>('smart_balance');
  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null);
  const [suggestions, setSuggestions] = useState<SuggestionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strategyOptions = [
    { value: 'smart_balance', label: 'Smart Balance', description: 'Balanced approach considering all factors', icon: Target },
    { value: 'fastest_wins', label: 'Fastest Wins', description: 'Prioritize low-effort tasks', icon: Zap },
    { value: 'high_impact', label: 'High Impact', description: 'Prioritize importance over everything', icon: TrendingUp },
    { value: 'deadline_driven', label: 'Deadline Driven', description: 'Prioritize based on due date', icon: Calendar }
  ];

  const addTask = () => {
    if (!currentTask.title || !currentTask.dueDate) {
      setError('Please fill in title and due date');
      return;
    }

    const newTask: TaskInput = {
      id: Date.now().toString(),
      title: currentTask.title,
      dueDate: currentTask.dueDate,
      estimatedHours: currentTask.estimatedHours || 1,
      importance: currentTask.importance || 5,
      dependencies: currentTask.dependencies?.map(d => d.trim()).filter(d => d) || []
    };

    setTasks([...tasks, newTask]);
    setCurrentTask({
      title: '',
      dueDate: '',
      estimatedHours: 1,
      importance: 5,
      dependencies: []
    });
    setError(null);
  };

  const parseJsonInput = () => {
    try {
      const parsedTasks = JSON.parse(jsonInput);
      if (Array.isArray(parsedTasks)) {
        const validTasks = parsedTasks.map((task, index) => ({
          id: task.id || `task-${index}`,
          title: task.title || 'Untitled Task',
          dueDate: task.dueDate || new Date().toISOString().split('T')[0],
          estimatedHours: task.estimatedHours || 1,
          importance: Math.min(10, Math.max(1, task.importance || 5)),
          dependencies: Array.isArray(task.dependencies) ? task.dependencies : []
        }));
        setTasks(validTasks);
        setJsonInput('');
        setError(null);
      } else {
        setError('JSON must be an array of tasks');
      }
    } catch (e) {
      setError('Invalid JSON format');
    }
  };

  const analyzeTasks = async () => {
    if (tasks.length === 0) {
      setError('Please add some tasks first');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/tasks/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tasks, strategy }),
      });

      const result = await response.json();

      if (result.success) {
        setAnalysisResult(result.data);
        setSuggestions(null);
      } else {
        setError(result.error || 'Analysis failed');
      }
    } catch (e) {
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const getSuggestions = async () => {
    if (tasks.length === 0) {
      setError('Please add some tasks first');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/tasks/suggest', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ tasks, strategy }),
      });

      const result = await response.json();

      if (result.success) {
        setSuggestions(result.data);
        setAnalysisResult(null);
      } else {
        setError(result.error || 'Failed to get suggestions');
      }
    } catch (e) {
      setError('Network error occurred');
    } finally {
      setLoading(false);
    }
  };

  const removeTask = (id: string) => {
    setTasks(tasks.filter(task => task.id !== id));
  };

  const getPriorityColor = (score: number) => {
    if (score >= 70) return 'bg-red-100 text-red-800 border-red-200';
    if (score >= 50) return 'bg-yellow-100 text-yellow-800 border-yellow-200';
    if (score >= 30) return 'bg-blue-100 text-blue-800 border-blue-200';
    return 'bg-gray-100 text-gray-800 border-gray-200';
  };

  const getPriorityLabel = (score: number) => {
    if (score >= 70) return 'High Priority';
    if (score >= 50) return 'Medium Priority';
    if (score >= 30) return 'Low Priority';
    return 'Very Low Priority';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric', 
      year: 'numeric' 
    });
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-4xl font-bold text-gray-900">Smart Task Analyzer</h1>
          <p className="text-lg text-gray-600">
            Intelligently score and prioritize your tasks based on multiple factors
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Strategy Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Target className="h-5 w-5" />
              Sorting Strategy
            </CardTitle>
            <CardDescription>
              Choose how tasks should be prioritized
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {strategyOptions.map((option) => {
                const Icon = option.icon;
                return (
                  <div
                    key={option.value}
                    className={`p-4 rounded-lg border-2 cursor-pointer transition-all ${
                      strategy === option.value
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                    onClick={() => setStrategy(option.value as SortingStrategy)}
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <Icon className="h-4 w-4" />
                      <h3 className="font-medium">{option.label}</h3>
                    </div>
                    <p className="text-sm text-gray-600">{option.description}</p>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Task Input */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Manual Task Entry */}
          <Card>
            <CardHeader>
              <CardTitle>Add Task Manually</CardTitle>
              <CardDescription>
                Enter task details one by one
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="title">Task Title *</Label>
                <Input
                  id="title"
                  value={currentTask.title || ''}
                  onChange={(e) => setCurrentTask({ ...currentTask, title: e.target.value })}
                  placeholder="e.g., Fix login bug"
                />
              </div>

              <div>
                <Label htmlFor="dueDate">Due Date *</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={currentTask.dueDate || ''}
                  onChange={(e) => setCurrentTask({ ...currentTask, dueDate: e.target.value })}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="estimatedHours">Estimated Hours</Label>
                  <Input
                    id="estimatedHours"
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={currentTask.estimatedHours || 1}
                    onChange={(e) => setCurrentTask({ ...currentTask, estimatedHours: parseFloat(e.target.value) })}
                  />
                </div>

                <div>
                  <Label htmlFor="importance">Importance (1-10)</Label>
                  <Input
                    id="importance"
                    type="number"
                    min="1"
                    max="10"
                    value={currentTask.importance || 5}
                    onChange={(e) => setCurrentTask({ ...currentTask, importance: parseInt(e.target.value) })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="dependencies">Dependencies (comma-separated IDs)</Label>
                <Input
                  id="dependencies"
                  value={currentTask.dependencies?.join(', ') || ''}
                  onChange={(e) => setCurrentTask({ 
                    ...currentTask, 
                    dependencies: e.target.value.split(',').map(d => d.trim()).filter(d => d)
                  })}
                  placeholder="e.g., task-1, task-2"
                />
              </div>

              <Button onClick={addTask} className="w-full">
                Add Task
              </Button>
            </CardContent>
          </Card>

          {/* Bulk JSON Input */}
          <Card>
            <CardHeader>
              <CardTitle>Bulk Task Import</CardTitle>
              <CardDescription>
                Paste JSON array of tasks for bulk import
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Textarea
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder='[{"title": "Fix login bug", "due_date": "2025-11-30", "estimated_hours": 3, "importance": 8, "dependencies": []}]'
                rows={8}
              />
              <Button onClick={parseJsonInput} variant="outline" className="w-full">
                Import JSON Tasks
              </Button>
            </CardContent>
          </Card>
        </div>

        {/* Current Tasks */}
        {tasks.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span>Current Tasks ({tasks.length})</span>
                <div className="flex gap-2">
                  <Button 
                    onClick={analyzeTasks} 
                    disabled={loading}
                    className="flex items-center gap-2"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Target className="h-4 w-4" />}
                    Analyze Tasks
                  </Button>
                  <Button 
                    onClick={getSuggestions} 
                    disabled={loading}
                    variant="outline"
                    className="flex items-center gap-2"
                  >
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Zap className="h-4 w-4" />}
                    Get Suggestions
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {tasks.map((task) => (
                  <div key={task.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{task.title}</h4>
                      <p className="text-sm text-gray-600">
                        Due: {formatDate(task.dueDate)} • {task.estimatedHours}h • Importance: {task.importance}/10
                      </p>
                      {task.dependencies.length > 0 && (
                        <p className="text-xs text-gray-500">
                          Dependencies: {task.dependencies.join(', ')}
                        </p>
                      )}
                    </div>
                    <Button
                      onClick={() => removeTask(task.id)}
                      variant="ghost"
                      size="sm"
                      className="text-red-600 hover:text-red-700"
                    >
                      Remove
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Results */}
        {(analysisResult || suggestions) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CheckCircle className="h-5 w-5 text-green-600" />
                Analysis Results
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="analysis" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="analysis">Task Analysis</TabsTrigger>
                  <TabsTrigger value="suggestions">Top Recommendations</TabsTrigger>
                </TabsList>

                <TabsContent value="analysis" className="space-y-4">
                  {analysisResult && (
                    <>
                      {analysisResult.circularDependencies.length > 0 && (
                        <Alert>
                          <AlertCircle className="h-4 w-4" />
                          <AlertDescription>
                            Circular dependencies detected: {analysisResult.circularDependencies.join(', ')}
                          </AlertDescription>
                        </Alert>
                      )}

                      <div className="space-y-3">
                        {analysisResult.scoredTasks.map((task, index) => (
                          <div key={task.id} className="border rounded-lg p-4 space-y-3">
                            <div className="flex items-start justify-between">
                              <div className="flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <span className="font-semibold text-lg">#{index + 1}</span>
                                  <h3 className="font-medium">{task.title}</h3>
                                  <Badge className={getPriorityColor(task.priorityScore)}>
                                    {getPriorityLabel(task.priorityScore)}
                                  </Badge>
                                </div>
                                <p className="text-sm text-gray-600 mb-2">{task.explanation}</p>
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                                  <div>
                                    <span className="font-medium">Due:</span> {formatDate(task.dueDate)}
                                  </div>
                                  <div>
                                    <span className="font-medium">Effort:</span> {task.estimatedHours}h
                                  </div>
                                  <div>
                                    <span className="font-medium">Importance:</span> {task.importance}/10
                                  </div>
                                  <div>
                                    <span className="font-medium">Score:</span> {task.priorityScore.toFixed(1)}
                                  </div>
                                </div>
                              </div>
                            </div>

                            {/* Score Breakdown */}
                            <div className="border-t pt-3">
                              <h4 className="font-medium mb-2">Score Breakdown:</h4>
                              <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                                <div className="flex justify-between">
                                  <span>Urgency:</span>
                                  <span>{task.scoreBreakdown.urgencyScore.toFixed(1)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Importance:</span>
                                  <span>{task.scoreBreakdown.importanceScore.toFixed(1)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Effort:</span>
                                  <span>{task.scoreBreakdown.effortScore.toFixed(1)}</span>
                                </div>
                                <div className="flex justify-between">
                                  <span>Dependencies:</span>
                                  <span>{task.scoreBreakdown.dependencyScore.toFixed(1)}</span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </TabsContent>

                <TabsContent value="suggestions" className="space-y-4">
                  {suggestions && (
                    <>
                      <Alert>
                        <Clock className="h-4 w-4" />
                        <AlertDescription>{suggestions.reasoning}</AlertDescription>
                      </Alert>

                      <div className="space-y-3">
                        {suggestions.recommendations.map((task, index) => (
                          <div key={task.id} className="border rounded-lg p-4 bg-green-50 border-green-200">
                            <div className="flex items-center gap-2 mb-2">
                              <span className="font-semibold text-lg">#{index + 1}</span>
                              <h3 className="font-medium">{task.title}</h3>
                              <Badge className={getPriorityColor(task.priorityScore)}>
                                {getPriorityLabel(task.priorityScore)}
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{task.explanation}</p>
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                              <div>
                                <span className="font-medium">Due:</span> {formatDate(task.dueDate)}
                              </div>
                              <div>
                                <span className="font-medium">Effort:</span> {task.estimatedHours}h
                              </div>
                              <div>
                                <span className="font-medium">Importance:</span> {task.importance}/10
                              </div>
                              <div>
                                <span className="font-medium">Score:</span> {task.priorityScore.toFixed(1)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}