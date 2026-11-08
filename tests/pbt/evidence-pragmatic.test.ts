import { describe, it, expect } from 'vitest';

// Business Logic Implementation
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

// Validation Functions
const validateStatusClaim = (claim: StatusClaim): string[] => {
  const errors: string[] = [];
  
  if (claim.status !== 'unknown' && claim.evidence.length === 0) {
    errors.push(`Non-unknown claim ${claim.attemptId} must have at least one evidence`);
  }
  
  claim.evidence.forEach((evidence, index) => {
    if (!evidence.date || !(evidence.date instanceof Date) || isNaN(evidence.date.getTime())) {
      errors.push(`Evidence ${index} for claim ${claim.attemptId} must have a valid date`);
    }
    if (!evidence.source || evidence.source.length === 0) {
      errors.push(`Evidence ${index} for claim ${claim.attemptId} must have a source`);
    }
  });
  
  return errors;
};

const validateChange = (change: Change): string[] => {
  const errors: string[] = [];
  
  if (change.captureBefore.date.getTime() >= change.captureAfter.date.getTime()) {
    errors.push(`Change ${change.attemptId}.${change.field} must have before.date < after.date`);
  }
  
  if (!change.captureBefore.url || !change.captureAfter.url) {
    errors.push(`Change ${change.attemptId}.${change.field} must have valid URLs`);
  }
  
  return errors;
};

const validateStatisticalClaims = (peerCount: number, analysisText: string): string[] => {
  const errors: string[] = [];
  
  if (peerCount < 8) {
    const statisticalPatterns = [
      /\b\d+%/i,  // Match any percentage
      /\bsurvival\s+rate/i,
      /\bprobability\b/i,
      /\bchance\b/i
    ];
    
    const hasStatisticalClaim = statisticalPatterns.some(pattern => pattern.test(analysisText));
    if (hasStatisticalClaim) {
      errors.push(`Cannot make statistical claims with only ${peerCount} peers (need 8+)`);
    }
  }
  
  return errors;
};

const validateTerminology = (analysisText: string): string[] => {
  const errors: string[] = [];
  const forbiddenPatterns = [
    /\bcopy\b/i,
    /\bcopied\b/i,
    /\bcopies\b/i,
    /\bcopying\b/i
  ];
  
  forbiddenPatterns.forEach(pattern => {
    if (pattern.test(analysisText)) {
      errors.push(`Analysis contains forbidden terminology: ${pattern}`);
    }
  });
  
  return errors;
};

const getEvidenceStrength = (sourceCount: number): string => {
  if (sourceCount >= 3) return '💎💎💎';
  if (sourceCount === 2) return '💎💎';
  if (sourceCount === 1) return '💎';
  return '🔮';
};

// Pragmatic Tests
describe('Pragmatic Evidence Rule Tests', () => {
  
  describe('Status Claim Validation', () => {
    it('validates active claim with evidence', () => {
      const claim: StatusClaim = {
        attemptId: 'test-1',
        status: 'active',
        evidence: [
          { source: 'https://example.com', date: new Date(), type: 'snapshot' }
        ]
      };
      
      const errors = validateStatusClaim(claim);
      expect(errors).toEqual([]);
    });
    
    it('rejects active claim without evidence', () => {
      const claim: StatusClaim = {
        attemptId: 'test-2',
        status: 'active',
        evidence: []
      };
      
      const errors = validateStatusClaim(claim);
      expect(errors).toContain('Non-unknown claim test-2 must have at least one evidence');
    });
    
    it('allows unknown claim without evidence', () => {
      const claim: StatusClaim = {
        attemptId: 'test-3',
        status: 'unknown',
        evidence: []
      };
      
      const errors = validateStatusClaim(claim);
      expect(errors).toEqual([]);
    });
    
    it('validates evidence dates', () => {
      const claim: StatusClaim = {
        attemptId: 'test-4',
        status: 'active',
        evidence: [
          { source: 'https://example.com', date: new Date('invalid'), type: 'snapshot' }
        ]
      };
      
      const errors = validateStatusClaim(claim);
      expect(errors).toContain('Evidence 0 for claim test-4 must have a valid date');
    });
  });
  
  describe('Change Validation', () => {
    it('validates change with proper dates', () => {
      const change: Change = {
        attemptId: 'test-1',
        field: 'pricing',
        captureBefore: { date: new Date('2023-01-01'), url: 'https://example.com/v1' },
        captureAfter: { date: new Date('2023-06-01'), url: 'https://example.com/v2' }
      };
      
      const errors = validateChange(change);
      expect(errors).toEqual([]);
    });
    
    it('rejects change with invalid dates', () => {
      const change: Change = {
        attemptId: 'test-2',
        field: 'pricing',
        captureBefore: { date: new Date('2023-06-01'), url: 'https://example.com/v1' },
        captureAfter: { date: new Date('2023-01-01'), url: 'https://example.com/v2' }
      };
      
      const errors = validateChange(change);
      expect(errors).toContain('Change test-2.pricing must have before.date < after.date');
    });
    
    it('rejects change with same dates', () => {
      const sameDate = new Date('2023-01-01');
      const change: Change = {
        attemptId: 'test-3',
        field: 'pricing',
        captureBefore: { date: sameDate, url: 'https://example.com/v1' },
        captureAfter: { date: new Date(sameDate.getTime()), url: 'https://example.com/v2' }
      };
      
      const errors = validateChange(change);
      expect(errors).toContain('Change test-3.pricing must have before.date < after.date');
    });
  });
  
  describe('Statistical Claims Validation', () => {
    it('allows statistical claims with sufficient peers', () => {
      const analysis = 'Based on 15 attempts, survival rate is 35%.';
      const errors = validateStatisticalClaims(15, analysis);
      expect(errors).toEqual([]);
    });
    
    it('rejects statistical claims with insufficient peers', () => {
      const analysis = 'Based on 5 attempts, survival rate is 35%.';
      const errors = validateStatisticalClaims(5, analysis);
      expect(errors).toContain('Cannot make statistical claims with only 5 peers (need 8+)');
    });
    
    it('allows non-statistical analysis with few peers', () => {
      const analysis = 'Found 5 similar attempts. Patterns suggest potential challenges.';
      const errors = validateStatisticalClaims(5, analysis);
      expect(errors).toEqual([]);
    });
    
    it('detects various statistical claim patterns', () => {
      const patterns = [
        'Survival rate: 35%',
        '50% chance of success',
        'Probability of success is 25%',
        'survival rate is 40%'
      ];
      
      patterns.forEach(pattern => {
        const errors = validateStatisticalClaims(3, pattern);
        expect(errors.length).toBeGreaterThan(0);
      });
    });
  });
  
  describe('Terminology Validation', () => {
    it('rejects "copy" terminology', () => {
      const analyses = [
        'This product is a copy of existing attempts',
        'Copied from previous implementations',
        'It copies the approach of similar products'
      ];
      
      analyses.forEach(analysis => {
        const errors = validateTerminology(analysis);
        expect(errors.length).toBeGreaterThan(0);
      });
    });
    
    it('allows appropriate terminology', () => {
      const analyses = [
        'This product shares similarities with previous attempts',
        'Historical attempts in this category show common patterns',
        'Similar approaches have been tried before'
      ];
      
      analyses.forEach(analysis => {
        const errors = validateTerminology(analysis);
        expect(errors).toEqual([]);
      });
    });
  });
  
  describe('Evidence Strength Calculation', () => {
    it('calculates correct strength indicators', () => {
      expect(getEvidenceStrength(0)).toBe('🔮');
      expect(getEvidenceStrength(1)).toBe('💎');
      expect(getEvidenceStrength(2)).toBe('💎💎');
      expect(getEvidenceStrength(3)).toBe('💎💎💎');
      expect(getEvidenceStrength(5)).toBe('💎💎💎');
    });
    
    it('handles edge cases', () => {
      expect(getEvidenceStrength(-1)).toBe('🔮');
      expect(getEvidenceStrength(100)).toBe('💎💎💎');
    });
  });
  
  describe('Integration Tests', () => {
    it('validates complete analysis scenario', () => {
      const claims: StatusClaim[] = [
        {
          attemptId: 'product-1',
          status: 'active',
          evidence: [
            { source: 'https://web.archive.org/example1', date: new Date('2023-01-01'), type: 'snapshot' }
          ]
        },
        {
          attemptId: 'product-2',
          status: 'unknown',
          evidence: []
        }
      ];
      
      const changes: Change[] = [
        {
          attemptId: 'product-1',
          field: 'pricing',
          captureBefore: { date: new Date('2023-01-01'), url: 'https://example.com/v1' },
          captureAfter: { date: new Date('2023-06-01'), url: 'https://example.com/v2' }
        }
      ];
      
      // Validate all claims
      const claimErrors = claims.flatMap(validateStatusClaim);
      expect(claimErrors).toEqual([]);
      
      // Validate all changes
      const changeErrors = changes.flatMap(validateChange);
      expect(changeErrors).toEqual([]);
      
      // Validate statistical claims
      const statisticalErrors = validateStatisticalClaims(claims.length, 'Based on 2 attempts, patterns suggest challenges.');
      expect(statisticalErrors).toEqual([]);
      
      // Validate terminology
      const terminologyErrors = validateTerminology('Shares patterns with historical attempts.');
      expect(terminologyErrors).toEqual([]);
    });
    
    it('catches multiple violations', () => {
      const invalidAnalysis = {
        claims: [
          {
            attemptId: 'bad-claim',
            status: 'active',
            evidence: []
          }
        ],
        changes: [
          {
            attemptId: 'bad-change',
            field: 'pricing',
            captureBefore: { date: new Date('2023-06-01'), url: '' },
            captureAfter: { date: new Date('2023-01-01'), url: '' }
          }
        ],
        analysisText: 'Copied from existing products with 50% survival rate',
        peerCount: 3
      };
      
      const errors = [
        ...invalidAnalysis.claims.flatMap(validateStatusClaim),
        ...invalidAnalysis.changes.flatMap(validateChange),
        ...validateStatisticalClaims(invalidAnalysis.peerCount, invalidAnalysis.analysisText),
        ...validateTerminology(invalidAnalysis.analysisText)
      ];
      
      expect(errors.length).toBeGreaterThan(0);
      expect(errors).toContain('Non-unknown claim bad-claim must have at least one evidence');
      expect(errors).toContain('Change bad-change.pricing must have before.date < after.date');
      expect(errors.some(e => e.includes('Cannot make statistical claims'))).toBe(true);
      expect(errors.some(e => e.includes('forbidden terminology'))).toBe(true);
    });
  });
});

// Example usage demonstration
describe('Example Usage', () => {
  it('demonstrates how to use validation in practice', () => {
    // Example 1: Valid analysis
    const validAnalysis = {
      peerCount: 10,
      claims: [
        {
          attemptId: 'biblestudy-app',
          status: 'active',
          evidence: [
            { source: 'https://web.archive.org/biblestudy', date: new Date('2023-01-15'), type: 'snapshot' },
            { source: 'https://github.com/biblestudy/commits', date: new Date('2023-03-20'), type: 'commit' }
          ]
        }
      ],
      changes: [],
      analysisText: 'Based on 10 historical attempts, 35% have survived with similar characteristics.'
    };
    
    const allErrors = [
      ...validAnalysis.claims.flatMap(validateStatusClaim),
      ...validateStatisticalClaims(validAnalysis.peerCount, validAnalysis.analysisText),
      ...validateTerminology(validAnalysis.analysisText)
    ];
    
    expect(allErrors).toEqual([]);
    
    // Example 2: Business rule violation demonstration
    const violations = [
      validateStatusClaim({ attemptId: 'test', status: 'active', evidence: [] }),
      validateStatisticalClaims(3, 'Survival rate is 50%'),
      validateTerminology('This is a copy of existing products')
    ].flat();
    
    expect(violations.length).toBe(3);
  });
});