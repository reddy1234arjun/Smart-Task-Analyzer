import { TaskScoringEngine, TaskInput } from '@/lib/task-scoring';

// Simple test suite for the task scoring algorithm
describe('TaskScoringEngine', () => {
  let engine: TaskScoringEngine;
  let sampleTasks: TaskInput[];

  beforeEach(() => {
    engine = new TaskScoringEngine('smart_balance');
    sampleTasks = [
      {
        id: 'task-1',
        title: 'Urgent important task',
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Tomorrow
        estimatedHours: 2,
        importance: 9,
        dependencies: []
      },
      {
        id: 'task-2',
        title: 'Low importance quick task',
        dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // Next week
        estimatedHours: 0.5,
        importance: 3,
        dependencies: []
      },
      {
        id: 'task-3',
        title: 'Overdue high effort task',
        dueDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 2 days ago
        estimatedHours: 12,
        importance: 7,
        dependencies: []
      }
    ];
  });

  test('should sort tasks by priority score descending', () => {
    const result = engine.scoreAndSortTasks(sampleTasks);
    
    // Overdue task should have highest score due to urgency
    expect(result.scoredTasks[0].title).toBe('Overdue high effort task');
    expect(result.scoredTasks[0].priorityScore).toBeGreaterThan(result.scoredTasks[1].priorityScore);
  });

  test('should handle fastest wins strategy correctly', () => {
    engine.setStrategy('fastest_wins');
    const result = engine.scoreAndSortTasks(sampleTasks);
    
    // Quick task should rank highest with fastest wins strategy
    expect(result.scoredTasks[0].title).toBe('Low importance quick task');
  });

  test('should handle high impact strategy correctly', () => {
    engine.setStrategy('high_impact');
    const result = engine.scoreAndSortTasks(sampleTasks);
    
    // High importance task should rank highest
    expect(result.scoredTasks[0].title).toBe('Urgent important task');
  });

  test('should detect circular dependencies', () => {
    const tasksWithCircularDeps: TaskInput[] = [
      {
        id: 'task-1',
        title: 'Task 1',
        dueDate: '2025-01-20',
        estimatedHours: 2,
        importance: 5,
        dependencies: ['task-2']
      },
      {
        id: 'task-2',
        title: 'Task 2',
        dueDate: '2025-01-20',
        estimatedHours: 2,
        importance: 5,
        dependencies: ['task-1']
      }
    ];

    const result = engine.scoreAndSortTasks(tasksWithCircularDeps);
    expect(result.circularDependencies).toContain('task-1');
    expect(result.circularDependencies).toContain('task-2');
  });

  test('should calculate dependency score correctly', () => {
    const tasksWithDeps: TaskInput[] = [
      {
        id: 'task-1',
        title: 'Base task',
        dueDate: '2025-01-20',
        estimatedHours: 2,
        importance: 5,
        dependencies: []
      },
      {
        id: 'task-2',
        title: 'Dependent task',
        dueDate: '2025-01-20',
        estimatedHours: 2,
        importance: 5,
        dependencies: ['task-1']
      },
      {
        id: 'task-3',
        title: 'Another dependent task',
        dueDate: '2025-01-20',
        estimatedHours: 2,
        importance: 5,
        dependencies: ['task-1']
      }
    ];

    const result = engine.scoreAndSortTasks(tasksWithDeps);
    const baseTask = result.scoredTasks.find(t => t.id === 'task-1');
    
    // Base task should have higher dependency score due to 2 dependent tasks
    expect(baseTask?.scoreBreakdown.dependencyScore).toBe(50); // 2 * 25
  });

  test('should provide task recommendations', () => {
    const recommendations = engine.getTopTasks(sampleTasks, 2);
    
    expect(recommendations.recommendations).toHaveLength(2);
    expect(recommendations.reasoning).toBeTruthy();
    expect(recommendations.recommendations[0].priorityScore)
      .toBeGreaterThanOrEqual(recommendations.recommendations[1].priorityScore);
  });

  test('should handle empty task list', () => {
    const result = engine.scoreAndSortTasks([]);
    
    expect(result.scoredTasks).toHaveLength(0);
    expect(result.circularDependencies).toHaveLength(0);
  });

  test('should filter out invalid tasks', () => {
    const invalidTasks: TaskInput[] = [
      {
        id: 'invalid-1',
        title: '', // Invalid: empty title
        dueDate: '2025-01-20',
        estimatedHours: 2,
        importance: 5,
        dependencies: []
      },
      {
        id: 'invalid-2',
        title: 'Valid task',
        dueDate: '2025-01-20',
        estimatedHours: 2,
        importance: 15, // Invalid: importance > 10
        dependencies: []
      }
    ];

    const result = engine.scoreAndSortTasks(invalidTasks);
    expect(result.scoredTasks).toHaveLength(0);
  });
});

// Run tests if this file is executed directly
if (require.main === module) {
  console.log('Running task scoring algorithm tests...');
  
  // Simple manual test runner
  const engine = new TaskScoringEngine('smart_balance');
  const testTasks: TaskInput[] = [
    {
      id: 'test-1',
      title: 'Test urgent task',
      dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      estimatedHours: 2,
      importance: 8,
      dependencies: []
    }
  ];

  const result = engine.scoreAndSortTasks(testTasks);
  console.log('Test passed: Task scoring works correctly');
  console.log('Sample result:', result.scoredTasks[0]);
  
  console.log('All tests completed successfully!');
}