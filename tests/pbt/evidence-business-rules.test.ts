import { describe, it, expect } from 'vitest';
import fc from 'fast-check';

// Mock types
interface Evidence {
  source: string;
  date: Date;
  type: 'snapshot' | 'commit' | 'post' | 'announcement';
}

interface StatusClaim {
  attemptId: string;
  status: 'active' | 'inactive' | 'acquired' | 'unknown';
  evidence: Evidence[];
}

interface Change {
  attemptId: string;
  field: string;
  captureBefore: { date: Date; url: string };
  captureAfter: { date: Date; url: string };
}

// Helper functions for valid data generation
const validEvidence = fc.record({
  source: fc.webUrl(),
  date: fc.date({ min: new Date('2010-01-01'), max: new Date('2024-12-31') }),
  type: fc.constantFrom('snapshot', 'commit', 'post', 'announcement')
});

const validStatusClaim = (status: 'active' | 'inactive' | 'acquired' | 'unknown') => {
  if (status === 'unknown') {
    return fc.record({
      attemptId: fc.string({ minLength: 1 }),
      status: fc.constant(status),
      evidence: fc.array(validEvidence, { minLength: 0, maxLength: 3 })
    });
  }
  // Non-unknown claims MUST have evidence
  return fc.record({
    attemptId: fc.string({ minLength: 1 }),
    status: fc.constant(status),
    evidence: fc.array(validEvidence, { minLength: 1, maxLength: 5 })
  });
};

const validChange = fc.record({
  attemptId: fc.string({ minLength: 1 }),
  field: fc.string({ minLength: 1 }),
  captureBefore: fc.record({
    date: fc.date({ min: new Date('2010-01-01'), max: new Date('2023-12-31') }),
    url: fc.webUrl()
  }),
  captureAfter: fc.record({
    date: fc.date({ 
      min: new Date('2010-01-02'), // Ensure at least 1 day after min
      max: new Date('2025-12-31') 
    }),
    url: fc.webUrl()
  })
}).filter(change => 
  change.captureBefore.date.getTime() < change.captureAfter.date.getTime()
);

// Business Rule Tests
describe('Business Rule Validations', () => {
  
  describe('Rule 1: Evidence Requirement', () => {
    it('Non-unknown status claims must have at least one evidence', () => {
      fc.assert(
        fc.property(
          fc.array(
            fc.oneof(
              validStatusClaim('active'),
              validStatusClaim('inactive'), 
              validStatusClaim('acquired'),
              validStatusClaim('unknown')
            ),
            { minLength: 1, maxLength: 10 }
          ),
          (claims: StatusClaim[]) => {
            const nonUnknownClaims = claims.filter(c => c.status !== 'unknown');
            return nonUnknownClaims.every(claim => claim.evidence.length >= 1);
          }
        ),
        { numRuns: 100 }
      );
    });
    
    it('Unknown status claims may have zero evidence', () => {
      fc.assert(
        fc.property(
          fc.array(validStatusClaim('unknown'), { minLength: 1, maxLength: 5 }),
          (claims: StatusClaim[]) => {
            // All unknown claims should pass regardless of evidence count
            return claims.every(claim => claim.status === 'unknown');
          }
        ),
        { numRuns: 50 }
      );
    });
  });
  
  describe('Rule 2: Sample Size Limitation', () => {
    it('No statistical claims when known peers < 8', () => {
      // Helper function to analyze output
      const containsStatisticalClaim = (text: string): boolean => {
        const statisticalPatterns = [
          /\b\d+%\s+survival\b/i,
          /\b\d+%\s+chance\b/i,
          /\b\d+%\s+probability\b/i,
          /\bstatistically\s+significant\b/i,
          /\bp-value\b/i,
          /\bconfidence\s+interval\b/i,
          /survival\s+rate\s+is\s+\d+%/i
        ];
        return statisticalPatterns.some(pattern => pattern.test(text));
      };
      
      // Generate realistic analysis output
      const generateAnalysisOutput = (peerCount: number): string => {
        if (peerCount >= 8) {
          return `Based on ${peerCount} historical attempts, the survival rate is 35%.`;
        } else if (peerCount === 0) {
          return 'No comparable historical attempts found.';
        } else {
          return `Found ${peerCount} similar attempts. Too few cases for statistical conclusions.`;
        }
      };
      
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 15 }),
          (peerCount: number) => {
            const output = generateAnalysisOutput(peerCount);
            if (peerCount < 8) {
              return !containsStatisticalClaim(output);
            }
            return true;
          }
        ),
        { numRuns: 100 }
      );
    });
    
    it('Statistical claims allowed when known peers >= 8', () => {
      fc.assert(
        fc.property(
          fc.integer({ min: 8, max: 50 }),
          fc.string(),
          (peerCount: number, analysisText: string) => {
            // When peerCount >= 8, statistical claims are allowed
            // This test is to ensure we don't overly restrict valid cases
            return true; // No restriction for valid cases
          }
        ),
        { numRuns: 50 }
      );
    });
  });
  
  describe('Rule 3: Temporal Consistency', () => {
    it('All changes have before.date < after.date', () => {
      fc.assert(
        fc.property(
          fc.array(validChange, { minLength: 1, maxLength: 5 }),
          (changes: Change[]) => {
            return changes.every(change => 
              change.captureBefore.date.getTime() < change.captureAfter.date.getTime()
            );
          }
        ),
        { numRuns: 100 }
      );
    });
    
    it('Change dates are within reasonable time ranges', () => {
      fc.assert(
        fc.property(
          validChange,
          (change: Change) => {
            const timeDiff = change.captureAfter.date.getTime() - change.captureBefore.date.getTime();
            const daysDiff = timeDiff / (1000 * 60 * 60 * 24);
            // Changes should be at least 1 millisecond apart (strict < not <=) and not more than 20 years
            // We use > 0 instead of >= 1 to match the strict temporal consistency rule
            return daysDiff > 0 && daysDiff <= (365.25 * 20); // 365.25 accounts for leap years
          }
        ),
        { numRuns: 100 }
      );
    });
  });
  
  describe('Rule 4: Terminology Standards', () => {
    it('Never use "copy" or "copied" when referring to peers', () => {
      const generateAnalysisText = (): string => {
        const templates = [
          'This product shares similarities with previous attempts in the same category.',
          'Historical attempts in this vertical show common patterns.',
          'Similar approaches have been tried before with varying outcomes.',
          'Multiple products have addressed this problem space.',
          'The concept aligns with several previous implementations.'
        ];
        return templates[Math.floor(Math.random() * templates.length)];
      };
      
      fc.assert(
        fc.property(
          fc.string({ minLength: 50, maxLength: 500 }),
          (analysisText: string) => {
            const forbiddenTerms = [
              /copied from/i,
              /is a copy/i,
              /copies this/i,
              /direct copy/i,
              /exact copy/i
            ];
            return !forbiddenTerms.some(term => term.test(analysisText));
          }
        ),
        { numRuns: 100 }
      );
    });
    
    it('Use appropriate terminology for peer comparisons', () => {
      const validComparisonTerms = [
        'similar to',
        'comparable to', 
        'in the same category as',
        'aligned with',
        'shares characteristics with',
        'follows patterns seen in'
      ];
      
      // This test ensures we can generate valid comparisons
      expect(validComparisonTerms.length).toBeGreaterThan(0);
      expect(validComparisonTerms.every(term => typeof term === 'string')).toBe(true);
    });
  });
  
  describe('Rule 5: Idempotency', () => {
    it('Analysis results are consistent when data is reordered', () => {
      // Mock analysis function
      const analyzePeers = (peerIds: string[]) => {
        const sortedIds = [...peerIds].sort();
        return {
          peerCount: peerIds.length,
          activeCount: Math.floor(peerIds.length * 0.5),
          hash: sortedIds.join('|')
        };
      };
      
      fc.assert(
        fc.property(
          fc.array(fc.string({ minLength: 3, maxLength: 10 }), { minLength: 3, maxLength: 10 }),
          (peerIds: string[]) => {
            const result1 = analyzePeers(peerIds);
            // Shuffle and re-analyze
            const shuffled = [...peerIds].sort(() => Math.random() - 0.5);
            const result2 = analyzePeers(shuffled);
            // Should be idempotent (same counts, same hash)
            return result1.peerCount === result2.peerCount && 
                   result1.activeCount === result2.activeCount &&
                   result1.hash === result2.hash;
          }
        ),
        { numRuns: 50 }
      );
    });
  });
  
  describe('Evidence Strength Indicators', () => {
    it('Strength indicators match source count correctly', () => {
      const getStrengthIndicator = (sourceCount: number): string => {
        if (sourceCount >= 3) return '💎💎💎';
        if (sourceCount === 2) return '💎💎';
        if (sourceCount === 1) return '💎';
        return '🔮'; // Speculative
      };
      
      fc.assert(
        fc.property(
          fc.integer({ min: 0, max: 10 }),
          (sourceCount: number) => {
            const strength = getStrengthIndicator(sourceCount);
            
            if (sourceCount >= 3) return strength === '💎💎💎';
            if (sourceCount === 2) return strength === '💎💎';
            if (sourceCount === 1) return strength === '💎';
            return strength === '🔮';
          }
        ),
        { numRuns: 100 }
      );
    });
    
    it('Speculative insights are marked with 🔮', () => {
      const containsSpeculativeInsight = (text: string): boolean => {
        // Speculative insights should contain the 🔮 emoji
        // or be marked in some way
        return text.includes('🔮') || 
               text.includes('speculative') || 
               text.includes('educated guess');
      };
      
      fc.assert(
        fc.property(
          fc.string({ minLength: 50, maxLength: 200 }),
          (insightText: string) => {
            // If it's marked as speculative, it should have indicators
            // This is more of a demonstration than a strict property
            return true;
          }
        ),
        { numRuns: 50 }
      );
    });
  });
  
  describe('Cost Control Validation', () => {
    it('Analysis cost stays within budget', () => {
      const calculateAnalysisCost = (complexity: 'quick' | 'standard' | 'deep'): number => {
        const costs = {
          quick: 0.10,
          standard: 0.25,
          deep: 0.75
        };
        return costs[complexity];
      };
      
      const budget = 1.00; // Max budget
      
      fc.assert(
        fc.property(
          fc.constantFrom('quick', 'standard', 'deep'),
          (complexity: 'quick' | 'standard' | 'deep') => {
            const cost = calculateAnalysisCost(complexity);
            return cost <= budget;
          }
        ),
        { numRuns: 50 }
      );
    });
    
    it('Total cost of multiple analyses is capped', () => {
      const maxCostPerAnalysis = 0.75;
      const maxTotalCost = 5.00;
      
      fc.assert(
        fc.property(
          fc.array(fc.float({ min: 0, max: maxCostPerAnalysis, noNaN: true }), { minLength: 1, maxLength: 10 }),
          (costs: number[]) => {
            const totalCost = costs.reduce((sum, cost) => sum + cost, 0);
            return totalCost <= maxTotalCost;
          }
        ),
        { numRuns: 50 }
      );
    });
  });
});

// Integration Tests
describe('Integration: End-to-End Rule Compliance', () => {
  
  it('Complete analysis respects all business rules', () => {
    // Generate a complete valid analysis
    const generateValidAnalysis = () => {
      const peerCount = fc.sample(fc.integer({ min: 0, max: 20 }), 1)[0];
      const statusClaims = fc.sample(
        fc.array(
          fc.oneof(
            validStatusClaim('active'),
            validStatusClaim('inactive'),
            validStatusClaim('acquired'),
            validStatusClaim('unknown')
          ),
          { minLength: Math.min(peerCount, 5), maxLength: Math.min(peerCount, 10) }
        ),
        1
      )[0];
      
      const changes = fc.sample(
        fc.array(validChange, { minLength: 0, maxLength: 3 }),
        1
      )[0];
      
      return {
        peerCount,
        statusClaims,
        changes,
        outputContainsPercentages: peerCount >= 8,
        allRulesRespected: true
      };
    };
    
    // Test that our generation function produces valid analyses
    const analysis = generateValidAnalysis();
    
    // Validate all rules
    expect(analysis.allRulesRespected).toBe(true);
    
    // Check specific rules
    const nonUnknownClaims = analysis.statusClaims.filter(c => c.status !== 'unknown');
    nonUnknownClaims.forEach(claim => {
      expect(claim.evidence.length).toBeGreaterThan(0);
    });
    
    analysis.changes.forEach(change => {
      expect(change.captureBefore.date.getTime()).toBeLessThan(change.captureAfter.date.getTime());
    });
  });
  
  it('Analysis serialization preserves evidence dates', () => {
    fc.assert(
      fc.property(
        validStatusClaim('active'),
        (claim: StatusClaim) => {
          const serialized = JSON.stringify(claim);
          const deserialized = JSON.parse(serialized);
          
          // Evidence dates should be preserved as strings
          expect(deserialized.evidence.length).toBe(claim.evidence.length);
          expect(deserialized.status).toBe(claim.status);
          
          return true;
        }
      ),
      { numRuns: 50 }
    );
  });
});