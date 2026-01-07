from datetime import datetime, timedelta
from io import BytesIO
from xhtml2pdf import pisa
from django.template.loader import render_to_string
from django.db.models import Sum, F
from weasyprint import HTML
from production.models import Harvest, FermentationBatch
from inventory.models import RawMaterial, InventoryTransaction
from sales.models import SalesRecord
from supplychain.models import DeliveryRoute

def generate_production_report(period_start, period_end):
    # Production metrics
    harvests = Harvest.objects.filter(
        harvest_date__gte=period_start,
        harvest_date__lte=period_end
    )
    
    fermentation_batches = FermentationBatch.objects.filter(
        start_date__gte=period_start,
        start_date__lte=period_end
    )
    
    context = {
        'period_start': period_start,
        'period_end': period_end,
        'total_harvests': harvests.count(),
        'total_yield': sum(h.yield_kg for h in harvests),
        'avg_quality': sum(h.predicted_quality for h in harvests) / harvests.count() if harvests.count() > 0 else 0,
        'completed_batches': fermentation_batches.filter(current_status='CP').count(),
        'batches_in_progress': fermentation_batches.exclude(current_status='CP').count(),
        'harvests': harvests,
        'batches': fermentation_batches
    }
    
    return render_pdf('reports/production_report.html', context)

def generate_financial_report(period_start, period_end):
    # Financial metrics
    inventory_costs = InventoryTransaction.objects.filter(
        transaction_date__gte=period_start,
        transaction_date__lte=period_end,
        transaction_type='RCV'
    ).aggregate(total_cost=Sum(F('quantity') * F('material__unit_cost')))['total_cost'] or 0
    
    sales_revenue = SalesRecord.objects.filter(
        sale_date__gte=period_start,
        sale_date__lte=period_end
    ).aggregate(total_revenue=Sum('revenue'))['total_revenue'] or 0
    
    logistics_costs = DeliveryRoute.objects.filter(
        scheduled_departure__gte=period_start,
        scheduled_departure__lte=period_end
    ).aggregate(total_cost=Sum('estimated_cost'))['total_cost'] or 0
    
    context = {
        'period_start': period_start,
        'period_end': period_end,
        'inventory_costs': inventory_costs,
        'sales_revenue': sales_revenue,
        'logistics_costs': logistics_costs,
        'gross_profit': sales_revenue - inventory_costs - logistics_costs
    }
    
    return render_pdf('reports/financial_report.html', context)

def render_pdf(template, context):
    html_string = render_to_string(template, context)
    pdf_file = BytesIO()
    pisa.CreatePDF(html_string, dest=pdf_file, encoding='UTF-8')
    pdf_file.seek(0)
    return pdf_file