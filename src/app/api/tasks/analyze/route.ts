import { NextRequest, NextResponse } from 'next/server';
import { analyzeTasks, TaskInput, SortingStrategy } from '@/lib/task-scoring';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tasks, strategy = 'smart_balance' }: { 
      tasks: TaskInput[]; 
      strategy?: SortingStrategy;
    } = body;

    // Validate input
    if (!Array.isArray(tasks)) {
      return NextResponse.json(
        { error: 'Tasks must be an array' },
        { status: 400 }
      );
    }

    // Validate strategy
    const validStrategies: SortingStrategy[] = ['smart_balance', 'fastest_wins', 'high_impact', 'deadline_driven'];
    if (!validStrategies.includes(strategy)) {
      return NextResponse.json(
        { error: 'Invalid strategy. Must be one of: ' + validStrategies.join(', ') },
        { status: 400 }
      );
    }

    // Analyze tasks
    const result = analyzeTasks(tasks, strategy);

    return NextResponse.json({
      success: true,
      data: result,
      strategy_used: strategy,
      total_tasks: tasks.length,
      scored_tasks: result.scoredTasks.length,
      circular_dependencies: result.circularDependencies
    });

  } catch (error) {
    console.error('Error analyzing tasks:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}