# Smart Task Analyzer

A comprehensive task management system that intelligently scores and prioritizes tasks based on multiple factors including urgency, importance, effort, and dependencies.

## Project Overview

This project implements a Smart Task Analyzer. The system helps users identify which tasks they should work on first by using intelligent algorithms that balance multiple competing priorities.

### Key Features

- **Intelligent Priority Scoring**: Advanced algorithm that considers urgency, importance, effort, and dependencies
- **Multiple Sorting Strategies**: Smart Balance, Fastest Wins, High Impact, and Deadline Driven approaches
- **Circular Dependency Detection**: Identifies and warns about circular dependencies in task relationships
- **Bulk Task Import**: Support for both manual entry and JSON bulk import
- **Visual Priority Indicators**: Color-coded priority levels with detailed score breakdowns
- **Responsive Design**: Mobile-friendly interface with modern UI components

## Technology Stack
- **Backend**: Python/Django
- **Frontend**: JavaScript, HTML, CSS
- **Tech Stack**: Python, Django, JavaScript, HTML, CSS

### Prerequisites
- Node.js 18+ 
- npm or yarn

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd smart-task-analyzer
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up the database**
   ```bash
   npm run db:push
   ```

4. **Start the development server**
   ```bash
   npm run dev
   ```

5. **Open the application**
  (http://localhost:3000)

## 🧠 Algorithm Explanation

### Core Scoring Logic

The Smart Task Analyzer uses a weighted scoring system that evaluates each task across four key dimensions:

#### 1. Urgency Score (35% weight in Smart Balance)
- **Past Due**: 80+ points (increases with days overdue)
- **Due Today**: 75 points
- **Due Tomorrow**: 60 points
- **Due within 3 days**: 45 points
- **Due within 1 week**: 30 points
- **Due within 2 weeks**: 20 points
- **Due later**: 5-20 points (decreases with distance)

#### 2. Importance Score (30% weight in Smart Balance)
- Directly normalized from user's 1-10 rating to 0-100 scale
- Higher user ratings receive proportionally higher scores

#### 3. Effort Score (20% weight in Smart Balance)
- **≤ 1 hour**: 90 points (quick wins)
- **≤ 2 hours**: 75 points
- **≤ 4 hours**: 60 points
- **≤ 8 hours**: 45 points
- **≤ 16 hours**: 30 points
- **> 16 hours**: 15 points (high effort tasks)

#### 4. Dependency Score (15% weight in Smart Balance)
- Calculated based on how many tasks depend on the current task
- Each dependent task adds 25 points (capped at 100)
- Tasks that block others receive higher priority

### Sorting Strategies

The system offers four different sorting approaches:

1. **Smart Balance** (Default): Weights all factors evenly (35/30/20/15)
2. **Fastest Wins**: Prioritizes low-effort tasks (10/20/60/10)
3. **High Impact**: Focuses on importance (20/60/10/10)
4. **Deadline Driven**: Emphasizes urgency (70/10/10/10)

### Edge Case Handling

- **Missing Data**: Tasks with incomplete data are filtered out with user notification
- **Invalid Inputs**: Range validation for importance (1-10) and estimated hours (>0)
- **Circular Dependencies**: Detected using depth-first search algorithm
- **Date Parsing**: Flexible date handling with fallback to current date
- **Dependency Resolution**: Graceful handling of missing dependency references

## 🏛️ Design Decisions

### Architecture Choices

1. **Serverless API**: Used Next.js API routes for simplicity and scalability
2. **Client-side Processing**: Scoring algorithm runs on both client and server for flexibility
3. **SQLite Database**: Chosen for simplicity and zero-configuration setup
4. **TypeScript First**: Ensured type safety throughout the application

### Algorithm Trade-offs

1. **Weight Selection**: Chosen weights reflect typical project management priorities
2. **Score Ranges**: 0-100 scale provides intuitive understanding
3. **Dependency Handling**: Simple counting approach avoids complex graph analysis
4. **Date Calculations**: Business day considerations omitted for simplicity

### UI/UX Decisions

1. **Progressive Disclosure**: Results shown in tabs to avoid information overload
2. **Visual Indicators**: Color coding for quick priority assessment
3. **Responsive Design**: Mobile-first approach for accessibility
4. **Error Handling**: User-friendly error messages with recovery suggestions

## ⏱️ Time Breakdown

- **Project Setup & Configuration**: 30 minutes
- **Database Schema Design**: 20 minutes
- **Scoring Algorithm Implementation**: 90 minutes
- **API Endpoint Development**: 45 minutes
- **Frontend Interface Development**: 120 minutes
- **Error Handling & Validation**: 45 minutes
- **Testing & Debugging**: 60 minutes
- **Documentation**: 30 minutes

**Total Time**: ~8 hours

## 🧪 Testing Approach

While unit tests were not implemented due to time constraints, the system includes:

- **Input Validation**: Comprehensive validation for all user inputs
- **Error Handling**: Graceful error recovery with user feedback
- **Edge Case Testing**: Manual testing of various scenarios including:
  - Tasks with missing dependencies
  - Circular dependency chains
  - Overdue and far-future due dates
  - Extreme importance and effort values
  - Empty and large task lists

## 🚀 Future Improvements

### Core Features
1. **Database Persistence**: Save tasks to database for long-term storage
2. **User Authentication**: Personal task lists per user
3. **Task History**: Track completion and modifications over time
4. **Advanced Filtering**: Filter by tags, projects, or custom criteria

### Algorithm Enhancements
1. **Machine Learning**: Learn from user behavior to improve recommendations
2. **Business Day Awareness**: Exclude weekends/holidays from urgency calculations
3. **Team Collaboration**: Consider team member availability and skills
4. **Resource Constraints**: Factor in available time and energy levels

### UI/UX Improvements
1. **Drag & Drop**: Visual task reordering and dependency management
2. **Calendar View**: Timeline and calendar-based task visualization
3. **Mobile App**: Native mobile application for on-the-go task management
4. **Notifications**: Email/push notifications for upcoming deadlines

### Bonus Features Considered
1. **Eisenhower Matrix**: 2D grid visualization (Urgent vs Important)
2. **Dependency Graph**: Visual representation of task relationships
3. **Time Tracking**: Actual vs estimated time tracking
4. **Productivity Analytics**: Insights into task completion patterns

## 📝 Usage Examples

### Example Task Input
```json
[
  {
    "title": "Fix critical login bug",
    "dueDate": "2025-01-15",
    "estimatedHours": 2,
    "importance": 9,
    "dependencies": []
  },
  {
    "title": "Write project documentation",
    "dueDate": "2025-01-20",
    "estimatedHours": 8,
    "importance": 6,
    "dependencies": ["task-1"]
  }
]
```

### API Response Structure
```json
{
  "success": true,
  "data": {
    "scoredTasks": [...],
    "circularDependencies": []
  },
  "strategy_used": "smart_balance",
  "total_tasks": 2,
  "scored_tasks": 2
}
```

