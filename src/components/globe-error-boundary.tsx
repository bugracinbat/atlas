"use client";
import {Component,type ReactNode} from "react";
/** Isolate renderer faults from the in-memory analysis workspace. */
export class GlobeErrorBoundary extends Component<{children:ReactNode;onUnavailable:()=>void},{failed:boolean}>{
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  componentDidCatch(){this.props.onUnavailable();}
  render(){return this.state.failed?<div className="globe-loading" role="status">Recovering the map…</div>:this.props.children;}
}
