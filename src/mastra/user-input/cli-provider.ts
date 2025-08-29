/**
 * CLI User Input Provider
 * Provides command-line interface for user input during orchestrator sessions
 */

import readline from "readline";
import { UserInputProvider, ExtendedUserInputProvider } from "./types";

/**
 * Simple CLI provider for basic text input
 */
export const cliProvider: UserInputProvider = async (prompt) => {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(`\n🤖 ${prompt}: `, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
};

/**
 * Extended CLI provider with confirmation and choice support
 */
export const extendedCliProvider: ExtendedUserInputProvider = async (prompt, options = {}) => {
  const { type = 'text', choices, defaultValue, timeout } = options;
  
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve, reject) => {
    let timeoutId: NodeJS.Timeout | undefined;
    
    // Setup timeout if specified
    if (timeout && timeout > 0) {
      timeoutId = setTimeout(() => {
        rl.close();
        if (defaultValue) {
          console.log(`\n⏰ Timeout reached, using default: ${defaultValue}`);
          resolve(defaultValue);
        } else {
          reject(new Error(`User input timeout after ${timeout}ms`));
        }
      }, timeout);
    }

    const formatPrompt = () => {
      let formattedPrompt = `\n🤖 ${prompt}`;
      
      if (type === 'confirm') {
        formattedPrompt += ' (y/N)';
      } else if (type === 'choice' && choices && choices.length > 0) {
        formattedPrompt += '\n';
        choices.forEach((choice, index) => {
          formattedPrompt += `   ${index + 1}. ${choice}\n`;
        });
        formattedPrompt += 'Choose (1-' + choices.length + ')';
      }
      
      if (defaultValue) {
        formattedPrompt += ` [${defaultValue}]`;
      }
      
      return formattedPrompt + ': ';
    };

    const handleAnswer = (answer: string) => {
      if (timeoutId) {
        clearTimeout(timeoutId);
      }
      rl.close();

      const trimmedAnswer = answer.trim();
      
      // Use default if empty answer and default exists
      if (!trimmedAnswer && defaultValue) {
        resolve(defaultValue);
        return;
      }

      switch (type) {
        case 'confirm':
          const confirmed = trimmedAnswer.toLowerCase() === 'y' || trimmedAnswer.toLowerCase() === 'yes';
          resolve(confirmed ? 'yes' : 'no');
          break;
          
        case 'choice':
          if (choices && choices.length > 0) {
            const choiceIndex = parseInt(trimmedAnswer) - 1;
            if (choiceIndex >= 0 && choiceIndex < choices.length) {
              resolve(choices[choiceIndex]);
            } else {
              console.log('❌ Invalid choice. Please try again.');
              // Restart the question
              setTimeout(() => {
                extendedCliProvider(prompt, options).then(resolve).catch(reject);
              }, 100);
            }
          } else {
            resolve(trimmedAnswer);
          }
          break;
          
        default:
          resolve(trimmedAnswer);
      }
    };

    rl.question(formatPrompt(), handleAnswer);
  });
};

/**
 * CLI provider with rich formatting and context display
 */
export const richCliProvider: ExtendedUserInputProvider = async (prompt, options = {}) => {
  const { type = 'text', choices, defaultValue } = options;
  
  // Display context information
  console.log('\n' + '='.repeat(60));
  console.log('🎯 ORCHESTRATOR USER INPUT REQUEST');
  console.log('='.repeat(60));
  
  // Call the extended CLI provider
  const result = await extendedCliProvider(prompt, options);
  
  console.log('='.repeat(60));
  console.log('✅ User input received');
  console.log('='.repeat(60) + '\n');
  
  return result;
};
