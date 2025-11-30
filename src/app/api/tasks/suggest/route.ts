import { NextRequest, NextResponse } from 'next/server';
import { getTaskRecommendations, TaskInput, SortingStrategy } from '@/lib/task-scoring';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const tasksParam = searchParams.get('tasks');
    const limitParam = searchParams.get('limit');
    const strategyParam = searchParams.get('strategy');

    if (!tasksParam) {
      return NextResponse.json(
        { error: 'Tasks parameter is required' },
        { status: 400 }
      );
    }

    // Parse and validate tasks
    let tasks: TaskInput[];
    try {
      tasks = JSON.parse(tasksParam);
      if (!Array.isArray(tasks)) {
        throw new Error('Tasks must be an array');
      }
    } catch (parseError) {
      return NextResponse.json(
        { error: 'Invalid tasks JSON format' },
        { status: 400 }
      );
    }

    // Parse limit
    const limit = limitParam ? parseInt(limitParam, 10) : 3;
    if (isNaN(limit) || limit < 1 || limit > 10) {
      return NextResponse.json(
        { error: 'Limit must be a number between 1 and 10' },
        { status: 400 }
      );
    }

    // Validate strategy
    const strategy: SortingStrategy = 
      (strategyParam as SortingStrategy) || 'smart_balance';
    const validStrategies: SortingStrategy[] = ['smart_balance', 'fastest_wins', 'high_impact', 'deadline_driven'];
    if (!validStrategies.includes(strategy)) {
      return NextResponse.json(
        { error: 'Invalid strategy. Must be one of: ' + validStrategies.join(', ') },
        { status: 400 }
      );
    }

    // Get recommendations
    const result = getTaskRecommendations(tasks, limit, strategy);

    return NextResponse.json({
      success: true,
      data: result,
      strategy_used: strategy,
      total_tasks: tasks.length,
      recommendations_count: result.recommendations.length
    });

  } catch (error) {
    console.error('Error getting task suggestions:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// Also support POST for consistency with analyze endpoint
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { 
      tasks, 
      limit = 3, 
      strategy = 'smart_balance' 
    }: { 
      tasks: TaskInput[]; 
      limit?: number;
      strategy?: SortingStrategy;
    } = body;

    // Validate input
    if (!Array.isArray(tasks)) {
      return NextResponse.json(
        { error: 'Tasks must be an array' },
        { status: 400 }
      );
    }

    // Validate limit
    if (typeof limit !== 'number' || limit < 1 || limit > 10) {
      return NextResponse.json(
        { error: 'Limit must be a number between 1 and 10' },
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

    // Get recommendations
    const result = getTaskRecommendations(tasks, limit, strategy);

    return NextResponse.json({
      success: true,
      data: result,
      strategy_used: strategy,
      total_tasks: tasks.length,
      recommendations_count: result.recommendations.length
    });

  } catch (error) {
    console.error('Error getting task suggestions:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}