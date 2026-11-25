// Questions used when the trivia API cannot be reached (offline, rate limit, error).
// Written by the team for young players, same shape as normalizeQuestion() in
// src/services/trivia.js. Kept easy on purpose: they also cover the first levels.
export const OFFLINE_QUESTIONS = [
    { question: 'How many legs does a spider have?', answer: '8', wrongAnswers: ['6', '4', '10'], difficulty: 'easy', category: 'Animals' },
    { question: 'Which animal is known as the king of the jungle?', answer: 'Lion', wrongAnswers: ['Tiger', 'Elephant', 'Giraffe'], difficulty: 'easy', category: 'Animals' },
    { question: 'What color do you get when you mix blue and yellow?', answer: 'Green', wrongAnswers: ['Purple', 'Orange', 'Pink'], difficulty: 'easy', category: 'Art' },
    { question: 'How many days are there in a week?', answer: '7', wrongAnswers: ['5', '6', '10'], difficulty: 'easy', category: 'General Knowledge' },
    { question: 'Which planet do we live on?', answer: 'Earth', wrongAnswers: ['Mars', 'Venus', 'Jupiter'], difficulty: 'easy', category: 'Science' },
    { question: 'What do bees make?', answer: 'Honey', wrongAnswers: ['Milk', 'Silk', 'Bread'], difficulty: 'easy', category: 'Animals' },
    { question: 'Which shape has three sides?', answer: 'Triangle', wrongAnswers: ['Square', 'Circle', 'Rectangle'], difficulty: 'easy', category: 'Math' },
    { question: 'What is frozen water called?', answer: 'Ice', wrongAnswers: ['Steam', 'Sand', 'Glass'], difficulty: 'easy', category: 'Science' },
    { question: 'How many months are there in a year?', answer: '12', wrongAnswers: ['10', '11', '13'], difficulty: 'easy', category: 'General Knowledge' },
    { question: 'Which animal says "moo"?', answer: 'Cow', wrongAnswers: ['Sheep', 'Pig', 'Duck'], difficulty: 'easy', category: 'Animals' },
    { question: 'What is the largest ocean on Earth?', answer: 'Pacific Ocean', wrongAnswers: ['Atlantic Ocean', 'Indian Ocean', 'Arctic Ocean'], difficulty: 'medium', category: 'Geography' },
    { question: 'Which is the closest star to Earth?', answer: 'The Sun', wrongAnswers: ['The Moon', 'Mars', 'The North Star'], difficulty: 'medium', category: 'Science' },
    { question: 'How many continents are there?', answer: '7', wrongAnswers: ['5', '6', '8'], difficulty: 'medium', category: 'Geography' },
    { question: 'What do plants need from the sun to grow?', answer: 'Light', wrongAnswers: ['Sound', 'Wind', 'Snow'], difficulty: 'medium', category: 'Science' },
    { question: 'Which animal is the largest on Earth?', answer: 'Blue whale', wrongAnswers: ['Elephant', 'Giraffe', 'Great white shark'], difficulty: 'medium', category: 'Animals' },
    { question: 'What is the capital city of France?', answer: 'Paris', wrongAnswers: ['Lyon', 'Marseille', 'Nice'], difficulty: 'medium', category: 'Geography' },
    { question: 'Which gas do people breathe in to live?', answer: 'Oxygen', wrongAnswers: ['Helium', 'Carbon dioxide', 'Hydrogen'], difficulty: 'hard', category: 'Science' },
    { question: 'Which planet is known as the Red Planet?', answer: 'Mars', wrongAnswers: ['Venus', 'Saturn', 'Mercury'], difficulty: 'hard', category: 'Science' },
    { question: 'How many minutes are there in two hours?', answer: '120', wrongAnswers: ['100', '60', '200'], difficulty: 'hard', category: 'Math' },
    { question: 'What is the longest river in Africa?', answer: 'Nile', wrongAnswers: ['Congo', 'Niger', 'Zambezi'], difficulty: 'hard', category: 'Geography' },
];
