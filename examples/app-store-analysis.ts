/**
 * App Store Analysis Example
 * 
 * Demonstrates how to use the app store analyzer tool
 * Run with: npx tsx examples/app-store-analysis.ts
 */

import { analyzeAppStore } from '../src/tools/app-store-analyzer';

async function main() {
  console.log('🍎 App Store Analysis Example\n');
  
  // Example 1: Analyze by URL
  console.log('Example 1: Analyzing YouVersion Bible by URL...\n');
  const result1 = await analyzeAppStore('https://apps.apple.com/us/app/youversion-bible/id282935706');
  
  if (result1.facts && result1.comparison) {
    console.log(`📱 ${result1.facts.facts.name}`);
    console.log(`   Developer: ${result1.facts.facts.developer}`);
    console.log(`   Category: ${result1.facts.facts.category}`);
    console.log(`   Rating: ${result1.facts.facts.rating?.toFixed(1)} ⭐ (${result1.facts.facts.ratingCount?.toLocaleString()} reviews)`);
    console.log(`   Price: ${result1.facts.facts.price === 0 ? 'Free' : `$${result1.facts.facts.price}`} (${result1.facts.facts.pricingModel})`);
    console.log('');
    
    console.log('📊 Category Benchmarks:');
    console.log(`   Average Rating: ${result1.comparison.peerAnalysis.benchmarks.avgRating.toFixed(1)} ⭐`);
    console.log(`   Average Reviews: ${result1.comparison.peerAnalysis.benchmarks.avgReviewCount.toLocaleString()}`);
    console.log(`   Free Apps: ${result1.comparison.peerAnalysis.benchmarks.freeAppsPercentage.toFixed(0)}%`);
    console.log(`   Apps Analyzed: ${result1.comparison.peerAnalysis.topAppsAnalyzed}`);
    console.log('');
    
    if (result1.comparison.gaps.length > 0) {
      console.log('🔍 Gaps vs Top Performers:');
      result1.comparison.gaps.forEach((gap, idx) => {
        console.log(`   ${idx + 1}. ${gap.metric}: ${gap.targetValue} vs ${gap.benchmarkValue}`);
        console.log(`      Difference: ${gap.difference} (${gap.significance})`);
        console.log(`      Evidence: ${gap.evidence}`);
      });
      console.log('');
    } else {
      console.log('✅ No significant gaps found - performing well vs category!\n');
    }
    
    console.log('✨ Success Patterns ' + result1.comparison.successPatterns.evidenceStrength + ':');
    result1.comparison.successPatterns.observations.forEach((obs, idx) => {
      console.log(`   ${idx + 1}. ${obs}`);
    });
    console.log('');
    
    console.log('🏆 Top 5 Performers:');
    result1.comparison.peerAnalysis.topPerformers.slice(0, 5).forEach((app, idx) => {
      console.log(`   ${idx + 1}. ${app.name} by ${app.developer}`);
      console.log(`      ${app.rating.toFixed(1)} ⭐ (${app.reviewCount.toLocaleString()} reviews) - ${app.price === 0 ? 'Free' : `$${app.price}`}`);
    });
    console.log('');
  }
  
  // Example 2: Analyze by ID only
  console.log('\nExample 2: Analyzing Duolingo by App ID...\n');
  const result2 = await analyzeAppStore('570060128'); // Duolingo
  
  if (result2.facts) {
    console.log(`📱 ${result2.facts.facts.name}`);
    console.log(`   ${result2.facts.facts.rating?.toFixed(1)} ⭐ with ${result2.facts.facts.ratingCount?.toLocaleString()} reviews`);
    console.log(`   Pricing: ${result2.facts.facts.pricingModel}`);
    console.log('');
  }
  
  // Example 3: Coverage report
  console.log('📋 Coverage Report:');
  console.log(`   Sources checked: ${result1.coverage.sourcesChecked.join(', ')}`);
  console.log(`   Data obtained: ${result1.coverage.dataObtained.join(', ')}`);
  console.log(`   API calls: ${result1.cost.apiCalls}`);
  console.log(`   Cost: $${result1.cost.estimatedCost.toFixed(2)}`);
  console.log('');
  
  // Example 4: Handle not found
  console.log('\nExample 3: Handling non-existent app...\n');
  const result3 = await analyzeAppStore('999999999999');
  
  if (!result3.facts) {
    console.log('❌ App not found');
    console.log(`   Unavailable: ${result3.coverage.dataUnavailable.join(', ')}`);
  }
}

main().catch(console.error);
