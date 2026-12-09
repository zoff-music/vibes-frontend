import { propagation } from '@opentelemetry/api';
import { W3CTraceContextPropagator } from '@opentelemetry/core';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-grpc';
import { NodeSDK } from '@opentelemetry/sdk-node';
import {
  ParentBasedSampler,
  TraceIdRatioBasedSampler,
} from '@opentelemetry/sdk-trace';

export { createTracedApiFetchLifecycle } from './apiTracing.ts';

function normalizeOtelEndpoint(endpoint: string | undefined) {
  if (!endpoint) {
    return 'http://localhost:4317';
  }

  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }

  return `http://${endpoint}`;
}

function parseRatio(raw: string | undefined) {
  const parsed = Number.parseFloat(raw ?? '');

  if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 1) {
    return parsed;
  }

  return 1;
}

export function initTracing(serviceName: string) {
  propagation.setGlobalPropagator(new W3CTraceContextPropagator());

  const traceExporter = new OTLPTraceExporter({
    url: normalizeOtelEndpoint(process.env.OTEL_ENDPOINT),
  });

  const sdk = new NodeSDK({
    serviceName,
    traceExporter,
    sampler: new ParentBasedSampler({
      root: new TraceIdRatioBasedSampler(
        parseRatio(process.env.OTEL_SAMPLER_PARAM),
      ),
    }),
    metricReaders: [],
  });

  sdk.start();

  return sdk;
}
