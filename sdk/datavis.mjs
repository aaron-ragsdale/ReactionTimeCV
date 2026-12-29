// Lazy, local, opt-in renderer. No DOM or network activity on import.
export async function createDataVis({enabled=false}={}){
  if(enabled!==true)return null;
  const {createDashboard,dashboardPresets}=await import("./datavis-dashboard.mjs");
  const {renderSVG,kinds,catalog,infer,stats,metrics,reachMeasures,reachSummary,numericColumns}=await import('./datavis-renderer.mjs?v=dashboard1');
  return {createDashboard,dashboardPresets,renderSVG,kinds,catalog,infer,stats,metrics,reachMeasures,reachSummary,numericColumns,
    mount(element,rows,options={}){
      const svg=renderSVG(rows,options);
      element.innerHTML=svg;
      let chart=element.firstElementChild;
      return {update(next,settings=options){
        const replacement=renderSVG(next,settings);
        if(element.firstElementChild!==chart)return;
        chart.outerHTML=replacement;
        chart=element.firstElementChild;
      },destroy(){chart?.remove()}};
    }
  };
}
