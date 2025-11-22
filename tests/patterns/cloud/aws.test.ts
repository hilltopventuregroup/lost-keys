/**
 * Tests for AWS patterns
 */

import { matchPatterns } from '../../../src/detection/matcher';
import { awsAccessKeyPattern, awsSecretKeyPattern } from '../../../src/patterns/cloud/aws';

describe('AWS Access Key Pattern', () => {
  it('should detect valid AWS access key', () => {
    const content = 'const key = "AKIAIOSFODNN7EXAMPLE";';
    const results = matchPatterns(content, [awsAccessKeyPattern]);

    expect(results).toHaveLength(1);
    expect(results[0].detected).toBe(true);
    expect(results[0].pattern?.name).toBe('AWS Access Key');
    expect(results[0].confidence).toBe(95);
    expect(results[0].value).toBe('AKIAIOSFODNN7EXAMPLE');
  });

  it('should detect multiple AWS keys in same file', () => {
    const content = `
      const key1 = "AKIAIOSFODNN7EXAMPLE";
      const key2 = "AKIAJG73EXAMPLE12345";
    `;
    const results = matchPatterns(content, [awsAccessKeyPattern]);

    expect(results).toHaveLength(2);
  });

  it('should not detect partial AWS key', () => {
    const content = 'const key = "AKIA123";'; // Too short
    const results = matchPatterns(content, [awsAccessKeyPattern]);

    expect(results).toHaveLength(0);
  });

  it('should not detect non-AWS string', () => {
    const content = 'const str = "AKIAXXX";'; // Wrong format
    const results = matchPatterns(content, [awsAccessKeyPattern]);

    expect(results).toHaveLength(0);
  });

  it('should detect AWS key in JSON', () => {
    const content = '{"aws_access_key_id": "AKIAIOSFODNN7EXAMPLE"}';
    const results = matchPatterns(content, [awsAccessKeyPattern]);

    expect(results).toHaveLength(1);
  });
});

describe('AWS Secret Key Pattern', () => {
  it('should detect AWS secret key assignment', () => {
    const content = 'aws_secret_access_key = "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"';
    const results = matchPatterns(content, [awsSecretKeyPattern]);

    expect(results).toHaveLength(1);
    expect(results[0].pattern?.name).toBe('AWS Secret Access Key');
    expect(results[0].confidence).toBe(90);
  });

  it('should detect AWS secret key with different casing', () => {
    const content = 'AWS_SECRET_ACCESS_KEY="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"';
    const results = matchPatterns(content, [awsSecretKeyPattern]);

    expect(results).toHaveLength(1);
  });

  it('should not detect without proper key length', () => {
    const content = 'aws_secret_access_key = "short"';
    const results = matchPatterns(content, [awsSecretKeyPattern]);

    expect(results).toHaveLength(0);
  });
});
