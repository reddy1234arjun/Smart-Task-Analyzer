export interface TaskInput {
  id: string;
  title: string;
  dueDate: string; // ISO date string
  estimatedHours: number;
  importance: number; // 1-10 scale
  dependencies: string[]; // array of task IDs
}

export interface ScoredTask extends TaskInput {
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

export type SortingStrategy = 
  | 'smart_balance' 
  | 'fastest_wins' 
  | 'high_impact' 
  | 'deadline_driven';

export interface ScoringWeights {
  urgency: number;
  importance: number;
  effort: number;
  dependencies: number;
}

const DEFAULT_WEIGHTS: ScoringWeights = {
  urgency: 0.35,
  importance: 0.30,
  effort: 0.20,
  dependencies: 0.15
};

const STRATEGY_WEIGHTS: Record<SortingStrategy, ScoringWeights> = {
  smart_balance: DEFAULT_WEIGHTS,
  fastest_wins: { urgency: 0.1, importance: 0.2, effort: 0.6, dependencies: 0.1 },
  high_impact: { urgency: 0.2, importance: 0.6, effort: 0.1, dependencies: 0.1 },
  deadline_driven: { urgency: 0.7, importance: 0.1, effort: 0.1, dependencies: 0.1 }
};

export class TaskScoringEngine {
  private weights: ScoringWeights;

  constructor(strategy: SortingStrategy = 'smart_balance') {
    this.weights = STRATEGY_WEIGHTS[strategy];
  }

  /**
   * Calculate urgency score based on due date
   * Higher score for more urgent tasks
   */
  private calculateUrgencyScore(dueDate: string): number {
    const now = new Date();
    const due = new Date(dueDate);
    const daysUntilDue = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    if (daysUntilDue < 0) {
      // Past due - very high urgency
      return Math.min(100, 80 + Math.abs(daysUntilDue) * 2);
    } else if (daysUntilDue === 0) {
      // Due today - high urgency
      return 75;
    } else if (daysUntilDue <= 1) {
      // Due tomorrow - high urgency
      return 60;
    } else if (daysUntilDue <= 3) {
      // Due within 3 days - medium-high urgency
      return 45;
    } else if (daysUntilDue <= 7) {
      // Due within a week - medium urgency
      return 30;
    } else if (daysUntilDue <= 14) {
      // Due within 2 weeks - low-medium urgency
      return 20;
    } else {
      // Due later - low urgency
      return Math.max(5, 20 - daysUntilDue / 7);
    }
  }

  /**
   * Calculate importance score (normalized to 0-100)
   */
  private calculateImportanceScore(importance: number): number {
    // Normalize 1-10 scale to 0-100
    return (importance / 10) * 100;
  }

  /**
   * Calculate effort score (lower effort = higher score)
   */
  private calculateEffortScore(estimatedHours: number): number {
    // Inverse relationship: less effort = higher score
    if (estimatedHours <= 1) return 90;
    if (estimatedHours <= 2) return 75;
    if (estimatedHours <= 4) return 60;
    if (estimatedHours <= 8) return 45;
    if (estimatedHours <= 16) return 30;
    return 15;
  }

  /**
   * Calculate dependency score (more dependencies = higher priority)
   */
  private calculateDependencyScore(
    task: TaskInput, 
    allTasks: TaskInput[]
  ): number {
    // Count how many tasks depend on this task
    const dependentTasks = allTasks.filter(t => 
      t.dependencies.includes(task.id)
    ).length;

    // More dependent tasks = higher priority
    return Math.min(100, dependentTasks * 25);
  }

  /**
   * Detect circular dependencies
   */
  private detectCircularDependencies(tasks: TaskInput[]): string[] {
    const visited = new Set<string>();
    const recursionStack = new Set<string>();
    const circularTasks: string[] = [];

    const hasCycle = (taskId: string, path: string[] = []): boolean => {
      if (recursionStack.has(taskId)) {
        // Found a cycle
        const cycleStart = path.indexOf(taskId);
        const cycle = path.slice(cycleStart);
        circularTasks.push(...cycle);
        return true;
      }

      if (visited.has(taskId)) {
        return false;
      }

      visited.add(taskId);
      recursionStack.add(taskId);

      const task = tasks.find(t => t.id === taskId);
      if (task) {
        for (const depId of task.dependencies) {
          if (hasCycle(depId, [...path, taskId])) {
            return true;
          }
        }
      }

      recursionStack.delete(taskId);
      return false;
    };

    for (const task of tasks) {
      if (!visited.has(task.id)) {
        hasCycle(task.id);
      }
    }

    return [...new Set(circularTasks)];
  }

  /**
   * Calculate comprehensive priority score for a task
   */
  private calculateTaskScore(
    task: TaskInput, 
    allTasks: TaskInput[]
  ): ScoredTask {
    const urgencyScore = this.calculateUrgencyScore(task.dueDate);
    const importanceScore = this.calculateImportanceScore(task.importance);
    const effortScore = this.calculateEffortScore(task.estimatedHours);
    const dependencyScore = this.calculateDependencyScore(task, allTasks);

    const totalScore = 
      (urgencyScore * this.weights.urgency) +
      (importanceScore * this.weights.importance) +
      (effortScore * this.weights.effort) +
      (dependencyScore * this.weights.dependencies);

    const explanation = this.generateExplanation(
      task,
      urgencyScore,
      importanceScore,
      effortScore,
      dependencyScore
    );

    return {
      ...task,
      priorityScore: Math.round(totalScore * 100) / 100,
      scoreBreakdown: {
        urgencyScore,
        importanceScore,
        effortScore,
        dependencyScore,
        totalScore: Math.round(totalScore * 100) / 100
      },
      explanation
    };
  }

  /**
   * Generate human-readable explanation for the score
   */
  private generateExplanation(
    task: TaskInput,
    urgencyScore: number,
    importanceScore: number,
    effortScore: number,
    dependencyScore: number
  ): string {
    const reasons: string[] = [];
    const now = new Date();
    const due = new Date(task.dueDate);
    const daysUntilDue = Math.ceil((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

    // Urgency explanation
    if (daysUntilDue < 0) {
      reasons.push(`Overdue by ${Math.abs(daysUntilDue)} days`);
    } else if (daysUntilDue === 0) {
      reasons.push('Due today');
    } else if (daysUntilDue <= 3) {
      reasons.push(`Due in ${daysUntilDue} days`);
    }

    // Importance explanation
    if (task.importance >= 8) {
      reasons.push('High importance');
    } else if (task.importance >= 6) {
      reasons.push('Medium importance');
    }

    // Effort explanation
    if (task.estimatedHours <= 2) {
      reasons.push('Quick win (low effort)');
    } else if (task.estimatedHours >= 8) {
      reasons.push('High effort task');
    }

    // Dependency explanation
    if (task.dependencies.length > 0) {
      reasons.push(`Has ${task.dependencies.length} dependencies`);
    }

    return reasons.length > 0 ? reasons.join(', ') : 'Standard priority task';
  }

  /**
   * Score and sort all tasks
   */
  public scoreAndSortTasks(tasks: TaskInput[]): {
    scoredTasks: ScoredTask[];
    circularDependencies: string[];
  } {
    // Validate input
    const validTasks = tasks.filter(task => {
      return task.title && 
             task.dueDate && 
             !isNaN(task.estimatedHours) && 
             task.importance >= 1 && 
             task.importance <= 10;
    });

    // Detect circular dependencies
    const circularDependencies = this.detectCircularDependencies(validTasks);

    // Score all tasks
    const scoredTasks = validTasks.map(task => 
      this.calculateTaskScore(task, validTasks)
    );

    // Sort by priority score (descending)
    scoredTasks.sort((a, b) => b.priorityScore - a.priorityScore);

    return {
      scoredTasks,
      circularDependencies
    };
  }

  /**
   * Get top N tasks for today
   */
  public getTopTasks(tasks: TaskInput[], limit: number = 3): {
    recommendations: ScoredTask[];
    reasoning: string;
  } {
    const { scoredTasks } = this.scoreAndSortTasks(tasks);
    const topTasks = scoredTasks.slice(0, limit);

    const reasoning = this.generateTopTasksReasoning(topTasks);

    return {
      recommendations: topTasks,
      reasoning
    };
  }

  /**
   * Generate reasoning for top task recommendations
   */
  private generateTopTasksReasoning(topTasks: ScoredTask[]): string {
    if (topTasks.length === 0) {
      return 'No tasks available for recommendation.';
    }

    const reasons: string[] = [];

    // Analyze patterns in top tasks
    const hasUrgent = topTasks.some(t => {
      const due = new Date(t.dueDate);
      const daysUntilDue = Math.ceil((due.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
      return daysUntilDue <= 1;
    });

    const hasImportant = topTasks.some(t => t.importance >= 8);
    const hasQuickWins = topTasks.some(t => t.estimatedHours <= 2);

    if (hasUrgent) reasons.push('addressing urgent deadlines');
    if (hasImportant) reasons.push('focusing on high-impact work');
    if (hasQuickWins) reasons.push('including quick wins for momentum');

    const baseReasoning = reasons.length > 0 
      ? `Recommended tasks prioritize ${reasons.join(', ')}.`
      : 'Tasks ranked by balanced priority scoring.';

    return `${baseReasoning} Start with the highest-scored task for optimal productivity.`;
  }

  /**
   * Update scoring strategy
   */
  public setStrategy(strategy: SortingStrategy): void {
    this.weights = STRATEGY_WEIGHTS[strategy];
  }

  /**
   * Get current strategy
   */
  public getStrategy(): SortingStrategy {
    const strategy = Object.entries(STRATEGY_WEIGHTS).find(
      ([_, weights]) => 
        weights.urgency === this.weights.urgency &&
        weights.importance === this.weights.importance &&
        weights.effort === this.weights.effort &&
        weights.dependencies === this.weights.dependencies
    );
    
    return strategy ? strategy[0] as SortingStrategy : 'smart_balance';
  }
}

// Export convenience functions
export function analyzeTasks(
  tasks: TaskInput[], 
  strategy: SortingStrategy = 'smart_balance'
) {
  const engine = new TaskScoringEngine(strategy);
  return engine.scoreAndSortTasks(tasks);
}

export function getTaskRecommendations(
  tasks: TaskInput[], 
  limit: number = 3,
  strategy: SortingStrategy = 'smart_balance'
) {
  const engine = new TaskScoringEngine(strategy);
  return engine.getTopTasks(tasks, limit);
}